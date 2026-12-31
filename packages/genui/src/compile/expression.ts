/*
 * A document's expressions as JavaScript: the same in every runtime's output. What JavaScript says
 * as briefly is written so; what it does not (a list that is empty is false, a date for people) is a
 * function of the `ops` module, noted in `Names.ops`.
 */

import { formOf } from "../expr";
import type { GenBinding, JsonObject, JsonValue } from "../format";
import { type DataRef, parseRef, toPointer } from "../refs";
import { bracket, type Doc, line, print } from "./doc";

/** What the code written so far names: what the component takes and imports. */
export interface Names {
  readonly ops: Set<string>;
  data: boolean;
  set: boolean;
  locale: boolean;
  timeZone: boolean;
  readonly actions: Set<string>;
  /** The application's refs it gives elements to, by name. */
  readonly refs: Set<string>;
}

/** A repeat around the code: the variable its item is, and how to say where the item is. */
export interface ScopeNames {
  readonly parent: ScopeNames | undefined;
  readonly as: string | undefined;
  readonly item: string;
  readonly index: string;
  /** Set when the code reads the index. */
  indexed: boolean;
  /** The pointer to the list, as the pieces of a template literal. */
  readonly list: readonly PointerPiece[];
}
type PointerPiece = { readonly text: string } | { readonly code: string };

type Kind = "string" | "number" | "boolean" | "list" | "unknown";
interface Js {
  readonly code: string;
  readonly kind: Kind;
  /** May be `undefined` or `null` as far as the document tells. */
  readonly missing: boolean;
  /** How tightly it binds: 1 a condition … 20 a name. */
  readonly level: number;
}

const js = (code: string, kind: Kind, level = 20, missing = false): Js => ({
  code,
  kind,
  missing,
  level,
});
const at = (value: Js, level: number) => (value.level < level ? `(${value.code})` : value.code);

const NAME = /^[A-Za-z_$][\w$]*$/;
export const isName = (text: string): boolean => NAME.test(text);

export function quote(text: string): string {
  const json = JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"');
  return text.includes("'") && !text.includes('"') ? `"${json}"` : `'${json.replace(/'/g, "\\'")}'`;
}

export const keyOf = (name: string): string => (isName(name) ? name : quote(name));

/** A property of `base` by its name or index. */
export const member = (base: string, name: string): string =>
  isName(name)
    ? `${base}.${name}`
    : /^(0|[1-9]\d*)$/.test(name)
      ? `${base}[${name}]`
      : `${base}[${quote(name)}]`;

const template = (text: string) => text.replace(/[\\`]|\$\{/g, (found) => `\\${found}`);

function scopeOf(ref: DataRef, scope: ScopeNames | undefined): ScopeNames | undefined {
  let current = scope;
  if (ref.kind === "relative") {
    for (let up = 0; up < ref.up; up++) current = current?.parent;
    return current;
  }
  if (ref.kind === "named")
    while (current !== undefined && current.as !== ref.name) current = current.parent;
  return current;
}

/** Where a reference is, as a pointer's pieces; `undefined` for one with no place (an index). */
export function pointerPieces(
  ref: DataRef,
  scope: ScopeNames | undefined,
): readonly PointerPiece[] | undefined {
  if (ref.kind === "absolute") return [{ text: toPointer(ref.segments) }];
  const found = scopeOf(ref, scope);
  if (found === undefined || ref.index) return undefined;
  return [
    ...found.list,
    { text: "/" },
    { code: found.index },
    ...(ref.segments.length === 0 ? [] : [{ text: toPointer(ref.segments) }]),
  ];
}

/** A reference's pointer as code, for `set`. */
export function pointerCode(text: string, scope: ScopeNames | undefined): string | undefined {
  const ref = parseRef(text);
  const pieces = ref === undefined ? undefined : pointerPieces(ref, scope);
  if (pieces === undefined) return undefined;
  for (let current = scope; current !== undefined; current = current.parent) {
    if (pieces.some((piece) => "code" in piece && piece.code === current.index)) {
      current.indexed = true;
    }
  }
  if (pieces.every((piece) => "text" in piece)) {
    return quote(pieces.map((piece) => ("text" in piece ? piece.text : "")).join(""));
  }
  return `\`${pieces
    .map((piece) => ("text" in piece ? template(piece.text) : `\${${piece.code}}`))
    .join("")}\``;
}

function reference(text: unknown, scope: ScopeNames | undefined, names: Names): Js {
  const ref = parseRef(text);
  if (ref === undefined) return js("undefined", "unknown", 20, true);
  if (ref.kind === "absolute") {
    names.data = true;
    return js(ref.segments.reduce(member, "data"), "unknown", 20, true);
  }
  const found = scopeOf(ref, scope);
  if (found === undefined) return js("undefined", "unknown", 20, true);
  if (ref.index) {
    found.indexed = true;
    return js(found.index, "number");
  }
  return js(ref.segments.reduce(member, found.item), "unknown", 20, true);
}

/** Any JSON as a JavaScript literal; `compute` writes an expression in it. */
export function literal(value: JsonValue, compute?: (value: JsonValue) => Doc | undefined): Doc {
  const own = compute?.(value);
  if (own !== undefined) return own;
  if (typeof value === "string") return quote(value);
  if (value === null || typeof value !== "object") return String(value);
  if (Array.isArray(value))
    return bracket(
      "[",
      value.map((item) => literal(item, compute)),
      "]",
      { type: "line", mode: "soft" },
    );
  return bracket(
    "{",
    Object.entries(value).map(([key, item]) => property(key, literal(item, compute))),
    "}",
    line,
  );
}

/** `key: value`, or `key` alone for a variable of the same name. */
export const property = (key: string, value: Doc): Doc =>
  value === key ? key : [`${keyOf(key)}: `, value];

/** A document's code on one line. */
export const flat = (doc: Doc) => print(doc, Number.POSITIVE_INFINITY);

const COMPARE: Readonly<Record<string, string>> = { lt: "<", lte: "<=", gt: ">", gte: ">=" };
const ARITHMETIC: Readonly<Record<string, readonly [string, number]>> = {
  add: ["+", 10],
  sub: ["-", 10],
  mul: ["*", 11],
};
const isLiteral = (value: Js) =>
  value.level === 20 && /^(['"\d]|-\d|true$|false$)/.test(value.code);

/** `expr` as JavaScript. */
export function expression(expr: unknown, scope: ScopeNames | undefined, names: Names): Js {
  const visit = (value: unknown) => expression(value, scope, names);
  const op = (name: string, args: readonly string[], kind: Kind, missing = false) => {
    names.ops.add(name);
    return js(`${name}(${args.join(", ")})`, kind, 20, missing);
  };
  switch (formOf(expr)) {
    case "value":
      if (typeof expr === "string") return js(quote(expr), "string");
      if (typeof expr === "number") return js(String(expr), "number");
      if (typeof expr === "boolean") return js(String(expr), "boolean");
      return js("undefined", "unknown", 20, true);
    case "list":
      return js(`[${(expr as unknown[]).map((item) => visit(item).code).join(", ")}]`, "list");
    case "ref":
      return reference((expr as { ref: string }).ref, scope, names);
    case "literal": {
      const value = (expr as { literal: JsonValue }).literal;
      return js(
        flat(literal(value)),
        typeof value === "object" ? "unknown" : (typeof value as Kind),
        20,
        value === null,
      );
    }
    case "op":
      break;
    default:
      return js("undefined", "unknown", 20, true);
  }
  const {
    op: name,
    args: raw = [],
    options,
  } = expr as {
    op: string;
    args?: unknown[];
    options?: JsonObject;
  };
  const args = raw.map(visit);
  const [a = js("undefined", "unknown"), b = js("undefined", "unknown"), c] = args;
  const all = args.map((arg) => arg.code);
  const truth = (value: Js): Js =>
    value.kind === "boolean" && !value.missing ? value : op("isTrue", [value.code], "boolean");
  const formats = (extra: readonly string[] = []) => {
    names.locale = true;
    const given = options === undefined || Object.keys(options).length === 0;
    return op(
      name,
      [
        a.code,
        "locale",
        ...(given ? (extra.length > 0 ? ["{}"] : []) : [flat(literal(options as JsonObject))]),
        ...extra,
      ],
      "string",
      true,
    );
  };
  switch (name) {
    case "eq":
    case "ne": {
      const not = name === "ne";
      if (raw[0] === null || raw[1] === null) {
        const other = raw[0] === null ? b : a;
        return js(`(${at(other, 4)} ?? null) ${not ? "!==" : "==="} null`, "boolean", 8);
      }
      if (isLiteral(a) || isLiteral(b)) {
        return js(`${at(a, 9)} ${not ? "!==" : "==="} ${at(b, 9)}`, "boolean", 8);
      }
      const same = op("equals", all, "boolean");
      return not ? js(`!${same.code}`, "boolean", 14) : same;
    }
    case "lt":
    case "lte":
    case "gt":
    case "gte":
      return js(`${at(a, 10)} ${COMPARE[name]} ${at(b, 10)}`, "boolean", 9);
    case "and":
      if (args.length === 1) return truth(a);
      return js(args.map((arg) => at(truth(arg), 5)).join(" && "), "boolean", 5);
    case "or":
      if (args.length === 1) return truth(a);
      return js(args.map((arg) => at(truth(arg), 5)).join(" || "), "boolean", 4);
    case "not":
      return js(`!${at(truth(a), 14)}`, "boolean", 14);
    case "if": {
      const other = c ?? js("undefined", "unknown", 20, true);
      return js(
        `${at(truth(a), 2)} ? ${at(b, 2)} : ${at(other, 1)}`,
        b.kind === other.kind ? b.kind : "unknown",
        1,
        b.missing || other.missing,
      );
    }
    case "coalesce": {
      const last = args[args.length - 1] ?? a;
      return js(
        args.map((arg) => at(arg, 6)).join(" ?? "),
        args.every((arg) => arg.kind === last.kind) ? last.kind : "unknown",
        args.length === 1 ? last.level : 3,
        last.missing,
      );
    }
    case "empty":
      return op("isEmpty", all, "boolean");
    case "length":
      return op("length", all, "number");
    case "contains":
      return op("contains", all, "boolean");
    case "add":
    case "sub":
    case "mul": {
      const [sign, level] = ARITHMETIC[name] as readonly [string, number];
      return js(
        args.map((arg, index) => at(arg, index === 0 ? level : level + 1)).join(` ${sign} `),
        "number",
        level,
      );
    }
    case "div":
    case "mod":
      if (typeof raw[1] === "number" && raw[1] !== 0) {
        return js(`${at(a, 11)} ${name === "div" ? "/" : "%"} ${at(b, 12)}`, "number", 11);
      }
      return op(name === "div" ? "divide" : "remainder", all, "number", true);
    case "min":
    case "max":
      if (args.length === 1) return op(name === "min" ? "least" : "most", all, "number", true);
      return js(`Math.${name}(${all.join(", ")})`, "number");
    case "sum": {
      const ref = typeof raw[1] === "string" ? parseRef(raw[1]) : undefined;
      return ref?.kind === "absolute"
        ? op(
            "sum",
            [`${at(a, 20)}.map((each) => ${ref.segments.reduce(member, "each")})`],
            "number",
          )
        : op("sum", [a.code], "number");
    }
    case "round":
      return args.length === 1 ? js(`Math.round(${a.code})`, "number") : op("round", all, "number");
    case "floor":
    case "ceil":
    case "abs":
      return js(`Math.${name}(${a.code})`, "number");
    case "string":
    case "concat":
      if (args.every((arg) => !arg.missing)) {
        return args.length === 1 && a.kind === "string"
          ? a
          : js(
              `\`${args
                .map((arg, index) =>
                  typeof raw[index] === "string"
                    ? template(raw[index] as string)
                    : `\${${arg.code}}`,
                )
                .join("")}\``,
              "string",
            );
      }
      return op("concat", all, "string");
    case "number":
      return op("toNumber", all, "number", true);
    case "lower":
      return js(`${at(a, 20)}.toLowerCase()`, "string");
    case "upper":
      return js(`${at(a, 20)}.toUpperCase()`, "string");
    case "trim":
      return js(`${at(a, 20)}.trim()`, "string");
    case "slice":
      return op("slice", all, "unknown");
    case "join":
      return op("join", all, "string");
    case "at":
      return js(`${at(a, 20)}.at(${b.code})`, "unknown", 20, true);
    case "formatDate":
      names.timeZone = true;
      return formats(["timeZone"]);
    case "formatNumber":
    case "formatRelative":
    case "formatList":
    case "plural":
      return formats();
    default:
      return js("undefined", "unknown", 20, true);
  }
}

/** A binding (a reference, or an expression) as JavaScript. */
export function binding(value: GenBinding, scope: ScopeNames | undefined, names: Names): Js {
  return typeof value === "string"
    ? reference(value, scope, names)
    : expression(value, scope, names);
}

/** A binding as a condition: what the renderer holds for true. */
export function condition(value: GenBinding, scope: ScopeNames | undefined, names: Names): string {
  const found = binding(value, scope, names);
  if (found.kind === "boolean" && !found.missing) return found.code;
  names.ops.add("isTrue");
  return `isTrue(${found.code})`;
}

/** `a ?? b`. */
export const orElse = (value: Js, other: string): string => `${at(value, 6)} ?? ${other}`;
