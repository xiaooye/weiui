/*
 * Expressions: values a document computes from its data, written as data. Never a string to
 * parse, never `eval` or `Function`: an expression is JSON, a tree of a fixed set of pure operators
 * over references and values.
 *
 *   "text", 3, true, null          itself
 *   [a, b]                          a list of each item's value
 *   { "ref": "/plan" }              the value at a data reference (see refs.ts)
 *   { "op": "eq", "args": [a, b] }  an operator over its arguments' values
 *   { "op": "formatNumber", "args": [a], "options": { "style": "percent" } }
 *   { "literal": { … } }            a value as written, lists and objects included
 *
 * Total: evaluation never throws. A value of the wrong kind, a division by zero, a date that is no
 * date, a step past the budget: each gives `null`, which a prop reads as "not set". Bounded: an
 * expression holds at most `maxExpressionSize` parts, nests at most 16 deep, and one evaluation
 * takes at most `EVALUATION_BUDGET` steps (a list's items count). Typed: `inferExpression` tells
 * what kinds of value an expression can give, so validation can tell a model that it fed text to a
 * true-or-false prop, before anything renders. Formatting goes through `Intl` in the document's
 * locale.
 */

import { isCalendarDate } from "./dates";
import { type GenError, genError, type JsonObject, type JsonValue, UNSAFE_KEYS } from "./format";
import { hasOwn, isPlainObject, jsonEqual } from "./json";
import { type DataRef, parseRef, resolveRef, type Scope } from "./refs";

/* ---------------------------------------------------------------------------------------------
 * Kinds of value, as bits: what an expression can give.
 * ------------------------------------------------------------------------------------------- */

export const STRING = 1;
export const NUMBER = 2;
export const BOOLEAN = 4;
export const ARRAY = 8;
export const OBJECT = 16;
export const NULL = 32;
/** Not known until it runs (a data reference): checked then. */
export const UNKNOWN = 64;
const KNOWN = STRING | NUMBER | BOOLEAN | ARRAY | OBJECT;
const ANY = KNOWN | NULL;

export function describeKinds(mask: number): string {
  const names: string[] = [];
  if (mask & STRING) names.push("text");
  if (mask & NUMBER) names.push("a number");
  if (mask & BOOLEAN) names.push("true or false");
  if (mask & ARRAY) names.push("a list");
  if (mask & OBJECT) names.push("an object");
  if (mask & NULL) names.push("null");
  if (mask & UNKNOWN) names.push("whatever the data holds");
  return names.length === 0 ? "nothing" : names.join(" or ");
}

function kindOf(value: JsonValue | undefined): number {
  if (value === undefined || value === null) return NULL;
  if (typeof value === "string") return STRING;
  if (typeof value === "number") return NUMBER;
  if (typeof value === "boolean") return BOOLEAN;
  return Array.isArray(value) ? ARRAY : OBJECT;
}

/** The truth of a value: `false`, `null`, `0`, `""`, `[]` and `{}` are false; the rest is true. */
export function truthy(value: JsonValue | undefined): boolean {
  if (value === undefined || value === null || value === false || value === 0 || value === "")
    return false;
  if (typeof value === "number") return !Number.isNaN(value);
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

/* ---------------------------------------------------------------------------------------------
 * The forms an expression takes.
 * ------------------------------------------------------------------------------------------- */

export type ExprForm = "value" | "list" | "ref" | "op" | "literal" | "object";

/** Which form `value` is. An object that is none of the three is `object`: not an expression. */
export function formOf(value: unknown): ExprForm {
  if (Array.isArray(value)) return "list";
  if (!isPlainObject(value)) return "value";
  const keys = Object.keys(value);
  if (keys.length === 1 && keys[0] === "ref") return "ref";
  if (keys.length === 1 && keys[0] === "literal") return "literal";
  if (
    hasOwn(value, "op") &&
    keys.every((key) => key === "op" || key === "args" || key === "options")
  )
    return "op";
  return "object";
}

/** Whether `value` is an expression object (a reference, an operator or a literal). */
export function isComputed(value: unknown): boolean {
  const form = formOf(value);
  return form === "ref" || form === "op" || form === "literal";
}

/* ---------------------------------------------------------------------------------------------
 * Evaluation.
 * ------------------------------------------------------------------------------------------- */

/** Steps one evaluation may take: every part, and every item a list operator reads. */
export const EVALUATION_BUDGET = 10_000;
const MAX_DEPTH = 16;

export interface ExprContext {
  readonly data: JsonValue;
  readonly scope: Scope | undefined;
  /** BCP 47; validated. */
  readonly locale: string;
  /** An IANA time zone for dates; the runtime's when absent. */
  readonly timeZone?: string;
  /** The longest text an expression may give. */
  readonly maxString: number;
}

class OverBudget extends Error {}

interface Run {
  readonly context: ExprContext;
  steps: number;
}

const step = (run: Run, count = 1) => {
  run.steps += count;
  if (run.steps > EVALUATION_BUDGET) throw new OverBudget();
};

const num = (value: JsonValue | undefined): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;
const finite = (value: number): JsonValue => (Number.isFinite(value) ? value : null);
const text = (value: JsonValue | undefined): string | undefined =>
  typeof value === "string" ? value : undefined;
function plain(value: JsonValue | undefined): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return value ? "true" : "false";
  return "";
}

/* Intl formatters are costly to build: a few are kept, by locale and options. */
const formatters = new Map<string, unknown>();
function cached<T>(key: string, make: () => T): T {
  const found = formatters.get(key);
  if (found !== undefined) return found as T;
  const made = make();
  if (formatters.size >= 64) formatters.delete(formatters.keys().next().value as string);
  formatters.set(key, made);
  return made;
}

/** `locale` if it is a valid BCP 47 tag, canonicalized; else `undefined`. */
export function canonicalLocale(locale: unknown): string | undefined {
  if (typeof locale !== "string" || locale.length === 0 || locale.length > 64) return undefined;
  try {
    return Intl.getCanonicalLocales(locale)[0];
  } catch {
    return undefined;
  }
}

function toDate(value: JsonValue | undefined): Date | undefined {
  let time: number;
  if (typeof value === "number") time = value;
  else if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) time = Date.parse(value);
  else return undefined;
  if (!Number.isFinite(time) || Math.abs(time) > 8.64e15) return undefined;
  return new Date(time);
}

function formatNumber(value: number, options: JsonObject, context: ExprContext): string {
  const key = `n|${context.locale}|${JSON.stringify(options)}`;
  return cached(
    key,
    () => new Intl.NumberFormat(context.locale, options as Intl.NumberFormatOptions),
  ).format(value);
}

/* ---------------------------------------------------------------------------------------------
 * The operators. Each says how many arguments it takes, what kinds each should be, what kind it
 * gives, which options it reads, and how it computes. A fixed list: nothing a document writes can
 * add to it.
 * ------------------------------------------------------------------------------------------- */

type OptionRule =
  | { readonly type: "string"; readonly enum?: readonly string[]; readonly max?: number }
  | { readonly type: "integer"; readonly min: number; readonly max: number }
  | { readonly type: "boolean" };

interface OpDef {
  readonly description: string;
  readonly min: number;
  readonly max: number;
  /** What each argument should be; the last applies to the rest. */
  readonly takes: readonly number[];
  readonly gives: number | ((args: readonly number[]) => number);
  readonly options?: Readonly<Record<string, OptionRule>>;
  /** Options that must be given. */
  readonly requires?: readonly string[];
  /** Builds what it formats with, from valid options: throws when `Intl` refuses them together. */
  readonly probe?: (options: JsonObject) => void;
  /** Short-circuits: computes its arguments itself. */
  readonly lazy?: (args: readonly unknown[], run: Run, depth: number) => JsonValue;
  readonly run?: (
    args: readonly JsonValue[],
    context: ExprContext,
    options: JsonObject,
  ) => JsonValue;
}

const style = (...values: string[]): OptionRule => ({ type: "string", enum: values });
const digits = (min: number, max: number): OptionRule => ({ type: "integer", min, max });
const flag: OptionRule = { type: "boolean" };
const DATE_PART = style("numeric", "2-digit");
const NUMBER_OPTIONS: Readonly<Record<string, OptionRule>> = {
  style: style("decimal", "percent", "currency", "unit"),
  currency: { type: "string", max: 3 },
  currencyDisplay: style("symbol", "narrowSymbol", "code", "name"),
  unit: { type: "string", max: 40 },
  unitDisplay: style("short", "narrow", "long"),
  notation: style("standard", "scientific", "engineering", "compact"),
  compactDisplay: style("short", "long"),
  signDisplay: style("auto", "never", "always", "exceptZero"),
  useGrouping: flag,
  minimumIntegerDigits: digits(1, 21),
  minimumFractionDigits: digits(0, 20),
  maximumFractionDigits: digits(0, 20),
  maximumSignificantDigits: digits(1, 21),
};
const DATE_OPTIONS: Readonly<Record<string, OptionRule>> = {
  dateStyle: style("full", "long", "medium", "short"),
  timeStyle: style("full", "long", "medium", "short"),
  weekday: style("long", "short", "narrow"),
  era: style("long", "short", "narrow"),
  year: DATE_PART,
  month: style("numeric", "2-digit", "long", "short", "narrow"),
  day: DATE_PART,
  hour: DATE_PART,
  minute: DATE_PART,
  second: DATE_PART,
  hour12: flag,
  timeZone: { type: "string", max: 64 },
  timeZoneName: style("short", "long", "shortOffset", "longOffset"),
};
const PLURAL_FORM: OptionRule = { type: "string", max: 500 };

const arithmetic =
  (apply: (a: number, b: number) => number) =>
  (args: readonly JsonValue[]): JsonValue => {
    const values = args.map(num);
    if (values.some((value) => value === undefined)) return null;
    return finite((values as number[]).reduce((a, b) => apply(a, b)));
  };
const numbersOf = (args: readonly JsonValue[]): number[] => {
  const list = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
  return list.map(num).filter((value): value is number => value !== undefined);
};
const compare =
  (test: (order: number) => boolean) =>
  ([a, b]: readonly JsonValue[]): JsonValue => {
    if (typeof a === "number" && typeof b === "number") return test(a - b);
    if (typeof a === "string" && typeof b === "string") return test(a < b ? -1 : a > b ? 1 : 0);
    return false;
  };
const stringOp =
  (apply: (value: string) => string) =>
  ([value]: readonly JsonValue[]): JsonValue => {
    const found = text(value);
    return found === undefined ? null : apply(found);
  };
const sameKind = (args: readonly number[]) => args.reduce((mask, arg) => mask | arg, 0);

const OPS: Readonly<Record<string, OpDef>> = {
  eq: {
    description: "the two values are equal",
    min: 2,
    max: 2,
    takes: [ANY],
    gives: BOOLEAN,
    run: ([a, b]) => jsonEqual(a, b),
  },
  ne: {
    description: "the two values differ",
    min: 2,
    max: 2,
    takes: [ANY],
    gives: BOOLEAN,
    run: ([a, b]) => !jsonEqual(a, b),
  },
  lt: {
    description: "a < b (numbers, or texts)",
    min: 2,
    max: 2,
    takes: [NUMBER | STRING],
    gives: BOOLEAN,
    run: compare((order) => order < 0),
  },
  lte: {
    description: "a ≤ b",
    min: 2,
    max: 2,
    takes: [NUMBER | STRING],
    gives: BOOLEAN,
    run: compare((order) => order <= 0),
  },
  gt: {
    description: "a > b",
    min: 2,
    max: 2,
    takes: [NUMBER | STRING],
    gives: BOOLEAN,
    run: compare((order) => order > 0),
  },
  gte: {
    description: "a ≥ b",
    min: 2,
    max: 2,
    takes: [NUMBER | STRING],
    gives: BOOLEAN,
    run: compare((order) => order >= 0),
  },
  and: {
    description: "every argument is true",
    min: 1,
    max: 8,
    takes: [ANY],
    gives: BOOLEAN,
    lazy: (args, run, depth) => args.every((arg) => truthy(evaluateIn(arg, run, depth))),
  },
  or: {
    description: "some argument is true",
    min: 1,
    max: 8,
    takes: [ANY],
    gives: BOOLEAN,
    lazy: (args, run, depth) => args.some((arg) => truthy(evaluateIn(arg, run, depth))),
  },
  not: {
    description: "the argument is false",
    min: 1,
    max: 1,
    takes: [ANY],
    gives: BOOLEAN,
    run: ([value]) => !truthy(value),
  },
  if: {
    description: "if the first is true, the second; else the third (or null)",
    min: 2,
    max: 3,
    takes: [ANY],
    gives: (args) => sameKind(args.slice(1)) | (args.length < 3 ? NULL : 0),
    lazy: (args, run, depth) =>
      truthy(evaluateIn(args[0], run, depth))
        ? evaluateIn(args[1], run, depth)
        : args.length > 2
          ? evaluateIn(args[2], run, depth)
          : null,
  },
  coalesce: {
    description: "the first argument that is not null",
    min: 1,
    max: 8,
    takes: [ANY],
    gives: (args) => sameKind(args),
    lazy: (args, run, depth) => {
      for (const arg of args) {
        const value = evaluateIn(arg, run, depth);
        if (value !== null) return value;
      }
      return null;
    },
  },
  empty: {
    description: 'null, "", an empty list or an empty object',
    min: 1,
    max: 1,
    takes: [ANY],
    gives: BOOLEAN,
    run: ([value]) =>
      value === null ||
      value === "" ||
      (Array.isArray(value) && value.length === 0) ||
      (isPlainObject(value) && Object.keys(value).length === 0),
  },
  length: {
    description: "the characters of a text, or the items of a list (0 for null)",
    min: 1,
    max: 1,
    takes: [STRING | ARRAY | OBJECT | NULL],
    gives: NUMBER,
    run: ([value]) => {
      if (typeof value === "string") return Array.from(value).length;
      if (Array.isArray(value)) return value.length;
      if (isPlainObject(value)) return Object.keys(value).length;
      return 0;
    },
  },
  contains: {
    description: "a text holds the other, or a list holds the value",
    min: 2,
    max: 2,
    takes: [STRING | ARRAY, ANY],
    gives: BOOLEAN,
    run: ([whole, part]) => {
      if (typeof whole === "string") return typeof part === "string" && whole.includes(part);
      if (Array.isArray(whole)) return whole.some((item) => jsonEqual(item, part));
      return false;
    },
  },
  add: {
    description: "the sum of the numbers",
    min: 2,
    max: 8,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: arithmetic((a, b) => a + b),
  },
  sub: {
    description: "a − b",
    min: 2,
    max: 2,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: arithmetic((a, b) => a - b),
  },
  mul: {
    description: "the product of the numbers",
    min: 2,
    max: 8,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: arithmetic((a, b) => a * b),
  },
  div: {
    description: "a ÷ b (null when b is 0)",
    min: 2,
    max: 2,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: arithmetic((a, b) => (b === 0 ? Number.NaN : a / b)),
  },
  mod: {
    description: "the remainder of a ÷ b",
    min: 2,
    max: 2,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: arithmetic((a, b) => (b === 0 ? Number.NaN : a % b)),
  },
  min: {
    description: "the smallest number (of the arguments, or of one list)",
    min: 1,
    max: 8,
    takes: [NUMBER | ARRAY],
    gives: NUMBER | NULL,
    run: (args) => {
      const values = numbersOf(args);
      return values.length === 0 ? null : Math.min(...values);
    },
  },
  max: {
    description: "the largest number (of the arguments, or of one list)",
    min: 1,
    max: 8,
    takes: [NUMBER | ARRAY],
    gives: NUMBER | NULL,
    run: (args) => {
      const values = numbersOf(args);
      return values.length === 0 ? null : Math.max(...values);
    },
  },
  sum: {
    description: "the sum of a list's numbers, or of each item's number at a pointer (/price)",
    min: 1,
    max: 2,
    takes: [ARRAY, STRING],
    gives: NUMBER,
    run: ([list, pointer]) => {
      if (!Array.isArray(list)) return 0;
      const ref = typeof pointer === "string" ? parseRef(pointer) : undefined;
      let total = 0;
      for (const item of list) {
        const value =
          ref?.kind === "absolute" ? num(resolveRef(ref, undefined, item).value) : num(item);
        if (value !== undefined) total += value;
      }
      return finite(total);
    },
  },
  round: {
    description: "rounded, to a number of decimals (0 by default)",
    min: 1,
    max: 2,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: ([value, places]) => {
      const n = num(value);
      if (n === undefined) return null;
      const d = Math.min(10, Math.max(0, Math.trunc(num(places) ?? 0)));
      const factor = 10 ** d;
      return finite(Math.round(n * factor) / factor);
    },
  },
  floor: {
    description: "rounded down",
    min: 1,
    max: 1,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: ([value]) => (num(value) === undefined ? null : Math.floor(value as number)),
  },
  ceil: {
    description: "rounded up",
    min: 1,
    max: 1,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: ([value]) => (num(value) === undefined ? null : Math.ceil(value as number)),
  },
  abs: {
    description: "without its sign",
    min: 1,
    max: 1,
    takes: [NUMBER],
    gives: NUMBER | NULL,
    run: ([value]) => (num(value) === undefined ? null : Math.abs(value as number)),
  },
  concat: {
    description: "the arguments as one text (null as nothing)",
    min: 1,
    max: 16,
    takes: [STRING | NUMBER | BOOLEAN | NULL],
    gives: STRING,
    run: (args) => args.map(plain).join(""),
  },
  string: {
    description: "the value as text",
    min: 1,
    max: 1,
    takes: [STRING | NUMBER | BOOLEAN | NULL],
    gives: STRING,
    run: ([value]) => plain(value),
  },
  number: {
    description: "the text as a number (null when it is none)",
    min: 1,
    max: 1,
    takes: [STRING | NUMBER],
    gives: NUMBER | NULL,
    run: ([value]) => {
      if (typeof value === "number") return finite(value);
      if (typeof value !== "string" || !/^\s*-?\d+(\.\d+)?([eE][+-]?\d+)?\s*$/.test(value))
        return null;
      return finite(Number(value));
    },
  },
  lower: {
    description: "in lower case",
    min: 1,
    max: 1,
    takes: [STRING],
    gives: STRING | NULL,
    run: stringOp((value) => value.toLowerCase()),
  },
  upper: {
    description: "in upper case",
    min: 1,
    max: 1,
    takes: [STRING],
    gives: STRING | NULL,
    run: stringOp((value) => value.toUpperCase()),
  },
  trim: {
    description: "without spaces at either end",
    min: 1,
    max: 1,
    takes: [STRING],
    gives: STRING | NULL,
    run: stringOp((value) => value.trim()),
  },
  slice: {
    description: "part of a text or a list, from start to end (negative counts from the end)",
    min: 2,
    max: 3,
    takes: [STRING | ARRAY, NUMBER],
    gives: (args) => {
      const kinds = args[0] ?? UNKNOWN;
      return (kinds & UNKNOWN ? UNKNOWN : kinds & (STRING | ARRAY)) | NULL;
    },
    run: ([value, start, end]) => {
      const from = num(start);
      if (from === undefined) return null;
      const to = end === undefined || end === null ? undefined : num(end);
      if (typeof value === "string") return Array.from(value).slice(from, to).join("");
      if (Array.isArray(value)) return value.slice(from, to);
      return null;
    },
  },
  join: {
    description: 'a list\'s values as one text, between each a separator (", " by default)',
    min: 1,
    max: 2,
    takes: [ARRAY, STRING],
    gives: STRING,
    run: ([list, separator]) =>
      Array.isArray(list)
        ? list.map(plain).join(typeof separator === "string" ? separator : ", ")
        : "",
  },
  at: {
    description: "a list's item at an index (negative counts from the end)",
    min: 2,
    max: 2,
    takes: [ARRAY, NUMBER],
    gives: UNKNOWN | NULL,
    run: ([list, index]) => {
      const at = num(index);
      if (!Array.isArray(list) || at === undefined || !Number.isInteger(at)) return null;
      return list.at(at) ?? null;
    },
  },
  formatNumber: {
    description: "a number for people, in the document's locale",
    min: 1,
    max: 1,
    takes: [NUMBER],
    gives: STRING | NULL,
    options: NUMBER_OPTIONS,
    probe: (options) => new Intl.NumberFormat("en", options as Intl.NumberFormatOptions),
    run: ([value], context, options) => {
      const n = num(value);
      return n === undefined ? null : formatNumber(n, options, context);
    },
  },
  formatDate: {
    description: "a date (ISO 8601 text, or milliseconds) for people, in the document's locale",
    min: 1,
    max: 1,
    takes: [STRING | NUMBER],
    gives: STRING | NULL,
    options: DATE_OPTIONS,
    probe: (options) => new Intl.DateTimeFormat("en", options as Intl.DateTimeFormatOptions),
    run: ([value], context, options) => {
      const date = toDate(value);
      if (date === undefined) return null;
      const all: JsonObject = { ...options };
      // A calendar date is a day, not an instant: read at UTC midnight, it is shown in UTC so
      // that no time zone moves it to the day before.
      if (all.timeZone === undefined && isCalendarDate(value)) all.timeZone = "UTC";
      if (all.timeZone === undefined && context.timeZone !== undefined)
        all.timeZone = context.timeZone;
      const key = `d|${context.locale}|${JSON.stringify(all)}`;
      return cached(
        key,
        () => new Intl.DateTimeFormat(context.locale, all as Intl.DateTimeFormatOptions),
      ).format(date);
    },
  },
  formatRelative: {
    description: 'a distance in time ("in 3 days", "2 hours ago"), in the given unit',
    min: 1,
    max: 1,
    takes: [NUMBER],
    gives: STRING | NULL,
    options: {
      unit: style("second", "minute", "hour", "day", "week", "month", "quarter", "year"),
      numeric: style("always", "auto"),
      style: style("long", "short", "narrow"),
    },
    requires: ["unit"],
    run: ([value], context, { unit, ...rest }) => {
      const n = num(value);
      if (n === undefined) return null;
      return cached(
        `r|${context.locale}|${JSON.stringify(rest)}`,
        () => new Intl.RelativeTimeFormat(context.locale, rest as Intl.RelativeTimeFormatOptions),
      ).format(n, unit as Intl.RelativeTimeFormatUnit);
    },
  },
  formatList: {
    description: '"a, b and c", in the document\'s locale',
    min: 1,
    max: 1,
    takes: [ARRAY],
    gives: STRING,
    options: {
      type: style("conjunction", "disjunction", "unit"),
      style: style("long", "short", "narrow"),
    },
    run: ([list], context, options) => {
      const items = Array.isArray(list) ? list.map(plain).filter((item) => item !== "") : [];
      return cached(
        `l|${context.locale}|${JSON.stringify(options)}`,
        () => new Intl.ListFormat(context.locale, options as Intl.ListFormatOptions),
      ).format(items);
    },
  },
  plural: {
    description:
      "the form of the count's plural category in the document's locale; \"#\" in it is the count",
    min: 1,
    max: 1,
    takes: [NUMBER],
    gives: STRING | NULL,
    options: {
      zero: PLURAL_FORM,
      one: PLURAL_FORM,
      two: PLURAL_FORM,
      few: PLURAL_FORM,
      many: PLURAL_FORM,
      other: PLURAL_FORM,
    },
    requires: ["other"],
    run: ([value], context, forms) => {
      const n = num(value);
      if (n === undefined) return null;
      const category =
        n === 0 && typeof forms.zero === "string"
          ? "zero"
          : cached(`p|${context.locale}`, () => new Intl.PluralRules(context.locale)).select(n);
      const form = forms[category] ?? forms.other;
      if (typeof form !== "string") return null;
      return form.replace(/#/g, formatNumber(n, {}, context));
    },
  },
};

/** The operators an expression may use. */
export const EXPRESSION_OPS: readonly string[] = Object.keys(OPS);

/** One line per operator, for a model: `name(arity): what it gives`. */
export function describeOps(): string[] {
  return Object.entries(OPS).map(([name, op]) => {
    const arity = op.min === op.max ? `${op.min}` : `${op.min}-${op.max}`;
    const options =
      op.options === undefined ? "" : ` options {${Object.keys(op.options).join(", ")}}`;
    return `${name}(${arity})${options}: ${op.description}`;
  });
}

function evaluateIn(expr: unknown, run: Run, depth: number): JsonValue {
  step(run);
  if (depth > MAX_DEPTH) return null;
  if (expr === null || typeof expr === "boolean" || typeof expr === "string") return expr;
  if (typeof expr === "number") return Number.isFinite(expr) ? expr : null;
  if (Array.isArray(expr)) {
    step(run, expr.length);
    return expr.map((item) => evaluateIn(item, run, depth + 1));
  }
  if (!isPlainObject(expr)) return null;
  switch (formOf(expr)) {
    case "ref": {
      const ref = parseRef(expr.ref);
      if (ref === undefined) return null;
      return resolveRef(ref, run.context.scope, run.context.data).value ?? null;
    }
    case "literal":
      return (expr.literal as JsonValue | undefined) ?? null;
    case "op": {
      const name = expr.op;
      const op = typeof name === "string" && hasOwn(OPS, name) ? OPS[name] : undefined;
      const args = Array.isArray(expr.args) ? expr.args : [];
      if (op === undefined || args.length < op.min || args.length > op.max) return null;
      if (op.lazy !== undefined) return op.lazy(args, run, depth + 1);
      const values = args.map((arg) => evaluateIn(arg, run, depth + 1));
      for (const value of values) if (Array.isArray(value)) step(run, value.length);
      const options = isPlainObject(expr.options) ? (expr.options as JsonObject) : {};
      if (op.options !== undefined && optionProblem(op, options) !== undefined) return null;
      return op.run?.(values, run.context, options) ?? null;
    }
    default:
      return null;
  }
}

/**
 * The value of `expr` in `context`: never throws. Anything wrong (a kind an operator does not
 * take, an `Intl` refusal, the step budget spent, a text longer than `maxString`) gives `null`.
 */
export function evaluate(expr: unknown, context: ExprContext): JsonValue {
  const run: Run = { context, steps: 0 };
  let value: JsonValue;
  try {
    value = evaluateIn(expr, run, 0);
  } catch {
    // OverBudget, or an Intl refusal (a currency, unit or time zone it does not know).
    return null;
  }
  return fits(value, context.maxString) ? value : null;
}

function fits(value: JsonValue, maxString: number): boolean {
  if (typeof value === "string") return value.length <= maxString;
  if (Array.isArray(value)) return value.every((item) => fits(item, maxString));
  if (isPlainObject(value)) return Object.values(value).every((item) => fits(item, maxString));
  return true;
}

/* ---------------------------------------------------------------------------------------------
 * Checking, before anything runs.
 * ------------------------------------------------------------------------------------------- */

function optionProblem(op: OpDef, options: Record<string, unknown>): string | undefined {
  const rules = op.options ?? {};
  for (const [key, value] of Object.entries(options)) {
    const rule = hasOwn(rules, key) ? rules[key] : undefined;
    if (rule === undefined) {
      const known = Object.keys(rules);
      return known.length > 0
        ? `"${key.slice(0, 40)}" is not an option; use ${known.join(", ")}.`
        : "it takes no options.";
    }
    if (rule.type === "boolean" && typeof value !== "boolean") return `${key} is true or false.`;
    if (rule.type === "integer") {
      if (
        typeof value !== "number" ||
        !Number.isInteger(value) ||
        value < rule.min ||
        value > rule.max
      )
        return `${key} is a whole number from ${rule.min} to ${rule.max}.`;
    }
    if (rule.type === "string") {
      if (typeof value !== "string") return `${key} is text.`;
      if (rule.enum !== undefined && !rule.enum.includes(value))
        return `${key} is one of ${rule.enum.join(", ")}.`;
      if (rule.max !== undefined && value.length > rule.max)
        return `${key} is at most ${rule.max} characters.`;
    }
  }
  for (const key of op.requires ?? []) {
    if (!hasOwn(options, key)) return `the option ${key} is needed.`;
  }
  return undefined;
}

/** What an expression can give: its kinds, and its possible values when all are written out. */
export interface ExprType {
  readonly mask: number;
  /** Every value it can give, when each is a literal (`{ if: [c, "solid", "outline"] }`). */
  readonly literals?: readonly JsonValue[];
}

export interface CheckOptions {
  readonly path: string;
  readonly nodeId?: string;
  readonly maxSize: number;
  readonly maxString: number;
  /** The document is of a newer minor version: an unknown operator is a warning, and gives null. */
  readonly lenient?: boolean;
}

/** References an expression reads, with where each is: for scope checks once the tree is known. */
export interface RefUse {
  readonly ref: DataRef;
  readonly path: string;
}

export interface Checked {
  readonly type: ExprType;
  readonly refs: readonly RefUse[];
}

/**
 * `expr` checked: its form, its operators and their arguments' kinds, its options, its size. The
 * problems go to `errors`, each with a hint; `undefined` when it cannot be used at all.
 */
export function checkExpression(
  expr: unknown,
  options: CheckOptions,
  errors: GenError[],
): Checked | undefined {
  const refs: RefUse[] = [];
  let size = 0;
  let broken = false;
  const fail = (path: string, message: string, hint: string) => {
    broken = true;
    errors.push(genError("invalid-expression", path, message, hint, options.nodeId));
  };

  const visit = (value: unknown, path: string, depth: number): ExprType => {
    size++;
    if (size === options.maxSize + 1) {
      fail(
        options.path,
        `The expression has more than ${options.maxSize} parts.`,
        "Compute less in one expression, or keep the value in data.",
      );
    }
    if (depth > MAX_DEPTH) {
      fail(path, `The expression nests deeper than ${MAX_DEPTH}.`, "Flatten it.");
      return { mask: NULL };
    }
    if (value === null) return { mask: NULL, literals: [null] };
    if (typeof value === "string") {
      if (value.length > options.maxString)
        fail(path, `Text longer than ${options.maxString} characters.`, "Shorten it.");
      return { mask: STRING, literals: [value] };
    }
    if (typeof value === "number") {
      if (!Number.isFinite(value)) fail(path, "A number must be finite.", "Write a finite number.");
      return { mask: NUMBER, literals: [value] };
    }
    if (typeof value === "boolean") return { mask: BOOLEAN, literals: [value] };
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) visit(item, `${path}.${index}`, depth + 1);
      return { mask: ARRAY };
    }
    if (!isPlainObject(value)) {
      fail(path, "Not an expression.", 'Write a value, { "ref": "/path" } or { "op": … }.');
      return { mask: NULL };
    }
    for (const key of Object.keys(value)) {
      if (UNSAFE_KEYS.has(key)) {
        fail(`${path}.${key}`, `The key "${key}" is not allowed.`, "Leave it out.");
        return { mask: NULL };
      }
    }
    switch (formOf(value)) {
      case "ref": {
        const ref = parseRef(value.ref);
        if (ref === undefined) {
          fail(
            `${path}.ref`,
            `${JSON.stringify(value.ref)?.slice(0, 70)} is not a data reference.`,
            'Write "/path" from the data root, "0/field" for the item a repeat shows, or "$name/field" for a named repeat\'s item; __proto__, constructor and prototype are not allowed.',
          );
          return { mask: NULL };
        }
        refs.push({ ref, path: `${path}.ref` });
        return { mask: ref.kind !== "absolute" && ref.index ? NUMBER | STRING : UNKNOWN | NULL };
      }
      case "literal": {
        const literal = value.literal as JsonValue;
        if (!fits(literal, options.maxString))
          fail(
            `${path}.literal`,
            `Text longer than ${options.maxString} characters.`,
            "Shorten it.",
          );
        return { mask: kindOf(literal), literals: [literal] };
      }
      case "op": {
        const name = value.op;
        const op = typeof name === "string" && hasOwn(OPS, name) ? OPS[name] : undefined;
        if (op === undefined) {
          const message = `${JSON.stringify(name)?.slice(0, 40)} is not an operator.`;
          if (options.lenient === true) {
            errors.push(
              genError(
                "unknown-field",
                `${path}.op`,
                message,
                "A newer version's operator: it gives null here.",
                options.nodeId,
                "warning",
              ),
            );
            return { mask: NULL };
          }
          fail(`${path}.op`, message, `Use one of: ${EXPRESSION_OPS.join(", ")}.`);
          return { mask: NULL };
        }
        const args = value.args === undefined ? [] : value.args;
        if (!Array.isArray(args)) {
          fail(`${path}.args`, "args is a list.", `Write "args": [ … ].`);
          return { mask: NULL };
        }
        if (args.length < op.min || args.length > op.max) {
          const arity = op.min === op.max ? `${op.min}` : `${op.min} to ${op.max}`;
          fail(
            `${path}.args`,
            `${name} takes ${arity} argument${op.max === 1 ? "" : "s"}, not ${args.length}.`,
            `${name}: ${op.description}.`,
          );
          return { mask: NULL };
        }
        const types = args.map((arg, index) => visit(arg, `${path}.args.${index}`, depth + 1));
        types.forEach((type, index) => {
          const takes = op.takes[Math.min(index, op.takes.length - 1)] ?? ANY;
          const known = type.mask & KNOWN;
          if (known !== 0 && (known & takes) === 0 && !(type.mask & UNKNOWN)) {
            fail(
              `${path}.args.${index}`,
              `${name} takes ${describeKinds(takes & ~NULL)} here, and this gives ${describeKinds(known)}.`,
              `${name}: ${op.description}.`,
            );
          }
        });
        if (value.options !== undefined) {
          if (op.options === undefined || !isPlainObject(value.options)) {
            fail(`${path}.options`, `${name} takes no options here.`, "Leave options out.");
          } else {
            const problem = optionProblem(op, value.options) ?? probe(op, value.options);
            if (problem !== undefined)
              fail(`${path}.options`, `${name}: ${problem}`, describeOpOptions(op));
          }
        } else if ((op.requires?.length ?? 0) > 0) {
          fail(`${path}.options`, `${name} needs options.`, describeOpOptions(op));
        }
        const masks = types.map((type) => type.mask);
        const gives = typeof op.gives === "number" ? op.gives : op.gives(masks);
        if (name === "if" || name === "coalesce") {
          const branches = name === "if" ? types.slice(1) : types;
          const literals = branches.every((type) => type.literals !== undefined)
            ? branches.flatMap((type) => type.literals ?? [])
            : undefined;
          const withElse =
            name === "if" && args.length < 3 && literals !== undefined
              ? [...literals, null]
              : literals;
          return withElse === undefined ? { mask: gives } : { mask: gives, literals: withElse };
        }
        return { mask: gives };
      }
      default:
        fail(
          path,
          "An object is not an expression.",
          'Write { "ref": … }, { "op": …, "args": […] }, or { "literal": … } for a value as written.',
        );
        return { mask: NULL };
    }
  };

  const type = visit(expr, options.path, 0);
  return broken ? undefined : { type, refs };
}

/** Why `Intl` refuses these options together (a currency style without a currency…), if it does. */
function probe(op: OpDef, options: Record<string, unknown>): string | undefined {
  if (op.probe === undefined) return undefined;
  try {
    op.probe(options as JsonObject);
    return undefined;
  } catch (error) {
    return `these options do not go together (${error instanceof Error ? error.message.slice(0, 120) : "refused"}).`;
  }
}

function describeOpOptions(op: OpDef): string {
  const rules = Object.entries(op.options ?? {}).map(([key, rule]) => {
    if (rule.type === "string" && rule.enum !== undefined) return `${key}: ${rule.enum.join("|")}`;
    if (rule.type === "integer") return `${key}: ${rule.min}-${rule.max}`;
    return `${key}: ${rule.type}`;
  });
  const required = op.requires === undefined ? "" : ` (${op.requires.join(", ")} required)`;
  return `Options${required}: ${rules.join(", ")}.`;
}

/** The kind bits a prop of this JSON type takes. */
export function maskOfType(type: string): number {
  switch (type) {
    case "string":
      return STRING;
    case "number":
    case "integer":
      return NUMBER;
    case "boolean":
      return BOOLEAN;
    case "array":
      return ARRAY;
    case "dateOrRange":
      return STRING | OBJECT;
    case "record":
      return OBJECT;
    default:
      return KNOWN;
  }
}

/** Whether an expression of type `type` may feed a value of kinds `takes`: its known kinds fit. */
export function fitsKinds(type: ExprType, takes: number): boolean {
  return (type.mask & KNOWN & ~takes) === 0;
}
