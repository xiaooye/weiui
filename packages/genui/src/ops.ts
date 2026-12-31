/*
 * `@weiui/genui/ops`: what an expression does that JavaScript has no short form for. Pure functions
 * of typed values: a compiled view imports the ones it uses, and the renderer's own operators
 * (`expr.ts`) format through the same ones. A value that is not there gives `undefined`, which a
 * prop reads as not set.
 */

import { fromLocalDate, isCalendarDate, toLocalDate } from "./dates";
import { jsonEqual } from "./json";

type Missing = null | undefined;
type Scalar = string | number | boolean | Missing;

/** The truth of a value: nothing, `false`, `0`, `""`, `[]` and `{}` are false. */
export function isTrue<T>(value: T): value is Exclude<T, Missing | false | 0 | ""> {
  if (value === undefined || value === null || value === false || value === 0 || value === "")
    return false;
  if (typeof value === "number") return !Number.isNaN(value);
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

/** Nothing, `""`, an empty list or an empty object. */
export function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  return typeof value === "object" && Object.keys(value).length === 0;
}

/** Whether two values are equal, lists and objects by what they hold. */
export function equals(a: unknown, b: unknown): boolean {
  return a === b || (a ?? null) === (b ?? null) || jsonEqual(a, b);
}

/** The values as one text, a missing one as nothing. */
export function concat(...parts: readonly Scalar[]): string {
  return parts
    .map((part) =>
      part === undefined || part === null || (typeof part === "number" && !Number.isFinite(part))
        ? ""
        : String(part),
    )
    .join("");
}

/** A list's values as one text. */
export function join(list: readonly Scalar[] | Missing, separator = ", "): string {
  return (list ?? []).map((item) => concat(item)).join(separator);
}

/** The characters of a text, the items of a list; 0 for nothing. */
export function length(value: string | readonly unknown[] | object | Missing): number {
  if (typeof value === "string") return Array.from(value).length;
  if (Array.isArray(value)) return value.length;
  return typeof value === "object" && value !== null ? Object.keys(value).length : 0;
}

/** Whether a text holds another, or a list a value. */
export function contains(whole: string | readonly unknown[] | Missing, part: unknown): boolean {
  if (typeof whole === "string") return typeof part === "string" && whole.includes(part);
  return Array.isArray(whole) && whole.some((item) => equals(item, part));
}

/** Part of a text (by its characters) or of a list. */
export function slice(value: string, start: number, end?: number): string;
export function slice<T>(value: readonly T[], start: number, end?: number): T[];
export function slice(value: string | readonly unknown[], start: number, end?: number) {
  return typeof value === "string"
    ? Array.from(value).slice(start, end).join("")
    : value.slice(start, end);
}

const finite = (value: number): number | undefined => (Number.isFinite(value) ? value : undefined);

/** a ÷ b; nothing when b is 0. */
export const divide = (a: number, b: number): number | undefined => finite(a / b);
/** The remainder of a ÷ b; nothing when b is 0. */
export const remainder = (a: number, b: number): number | undefined => finite(a % b);

/** Rounded to a number of decimals. */
export function round(value: number, places = 0): number {
  const factor = 10 ** Math.min(10, Math.max(0, Math.trunc(places)));
  return Math.round(value * factor) / factor;
}

const numbers = (list: readonly (number | Missing)[]): number[] =>
  list.filter((item): item is number => typeof item === "number" && Number.isFinite(item));

/** The sum of a list's numbers. */
export const sum = (list: readonly (number | Missing)[]): number =>
  numbers(list).reduce((total, value) => total + value, 0);
/** The smallest number of a list; nothing for an empty one. */
export const least = (list: readonly (number | Missing)[]): number | undefined =>
  finite(Math.min(...numbers(list)));
/** The largest number of a list; nothing for an empty one. */
export const most = (list: readonly (number | Missing)[]): number | undefined =>
  finite(Math.max(...numbers(list)));

/** A text as a number; nothing when it is none. */
export function toNumber(value: string | number | Missing): number | undefined {
  if (typeof value === "number") return finite(value);
  if (typeof value !== "string" || !/^\s*-?\d+(\.\d+)?([eE][+-]?\d+)?\s*$/.test(value))
    return undefined;
  return finite(Number(value));
}

/** The words of an error that stands in a node's place. */
export const errorText = (value: unknown, fallback = "Something went wrong."): string =>
  typeof value === "string" ? value : value instanceof Error ? value.message : fallback;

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

/** A number for people. */
export function formatNumber(
  value: number | Missing,
  locale: string,
  options: Intl.NumberFormatOptions = {},
): string | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return cached(
    `n|${locale}|${JSON.stringify(options)}`,
    () => new Intl.NumberFormat(locale, options),
  ).format(value);
}

function dateOf(value: string | number | Date | Missing): Date | undefined {
  let time: number;
  if (value instanceof Date) time = value.getTime();
  else if (typeof value === "number") time = value;
  else if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) time = Date.parse(value);
  else return undefined;
  if (!Number.isFinite(time) || Math.abs(time) > 8.64e15) return undefined;
  return new Date(time);
}

/** A date (ISO 8601 text, or milliseconds) for people. */
export function formatDate(
  value: string | number | Date | Missing,
  locale: string,
  options: Intl.DateTimeFormatOptions = {},
  timeZone?: string,
): string | undefined {
  const date = dateOf(value);
  if (date === undefined) return undefined;
  const all = { ...options };
  // A calendar date is a day, not an instant: read at UTC midnight, it is shown in UTC so that no
  // time zone moves it to the day before.
  if (all.timeZone === undefined && isCalendarDate(value)) all.timeZone = "UTC";
  if (all.timeZone === undefined && timeZone !== undefined) all.timeZone = timeZone;
  return cached(
    `d|${locale}|${JSON.stringify(all)}`,
    () => new Intl.DateTimeFormat(locale, all),
  ).format(date);
}

/** A distance in time ("in 3 days", "2 hours ago"). */
export function formatRelative(
  value: number | Missing,
  locale: string,
  { unit, ...options }: Intl.RelativeTimeFormatOptions & { unit: Intl.RelativeTimeFormatUnit },
): string | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return cached(
    `r|${locale}|${JSON.stringify(options)}`,
    () => new Intl.RelativeTimeFormat(locale, options),
  ).format(value, unit);
}

/** "a, b and c". */
export function formatList(
  list: readonly Scalar[] | Missing,
  locale: string,
  options: Intl.ListFormatOptions = {},
): string {
  return cached(
    `l|${locale}|${JSON.stringify(options)}`,
    () => new Intl.ListFormat(locale, options),
  ).format((list ?? []).map((item) => concat(item)).filter((item) => item !== ""));
}

/** The form of the count's plural category; `#` in it is the count. */
export function plural(
  value: number | Missing,
  locale: string,
  forms: { readonly other: string } & Readonly<Partial<Record<Intl.LDMLPluralRule, string>>>,
): string | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const category =
    value === 0 && forms.zero !== undefined
      ? "zero"
      : cached(`p|${locale}`, () => new Intl.PluralRules(locale)).select(value);
  return (forms[category] ?? forms.other).replace(/#/g, formatNumber(value, locale) ?? "");
}

type Day = string | Missing;
/** A calendar date (`2026-03-01`) as the `Date` a date picker takes, and back. */
export const toDay = (value: Day): Date | null => toLocalDate(value ?? undefined) ?? null;
export const fromDay = (value: Date | null): string | null =>
  value === null ? null : fromLocalDate(value);
/** A range of calendar dates as the two `Date`s a date picker takes, and back. */
export const toDays = (
  value: { readonly start: Day; readonly end: Day } | Missing,
): [Date | null, Date | null] => [toDay(value?.start), toDay(value?.end)];
export const fromDays = ([start, end]: readonly [Date | null, Date | null]) => ({
  start: fromDay(start),
  end: fromDay(end),
});
