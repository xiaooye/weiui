/*
 * Dates in a document: calendar dates as ISO 8601 text, `YYYY-MM-DD`, and ranges of them as
 * `{ "start", "end" }`. A calendar date has no time and no zone: it is the same day wherever it is
 * read, so it is turned into a `Date` at local midnight for a component, and read back from one by
 * its local year, month and day. Display goes through `Intl` in the document's locale.
 */

import type { JsonObject, JsonValue } from "./format";
import { isPlainObject } from "./json";

/** `YYYY-MM-DD`, months 01–12, days 01–31 (whether the day exists is checked apart). */
export const DATE_PATTERN = "^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$";
const DATE = new RegExp(DATE_PATTERN);

/** Whether `value` is a calendar date that exists (`2026-02-29` does not). */
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export interface DateRange {
  readonly start: string;
  readonly end: string;
}

/** Whether `value` is `{ start, end }`, both calendar dates, start not after end, nothing else. */
export function isDateRange(value: unknown): value is DateRange & JsonObject {
  return (
    isPlainObject(value) &&
    Object.keys(value).length === 2 &&
    isCalendarDate(value.start) &&
    isCalendarDate(value.end) &&
    value.start <= value.end
  );
}

/** A calendar date as a `Date` at local midnight; `undefined` for anything else. */
export function toLocalDate(value: JsonValue | undefined): Date | undefined {
  if (!isCalendarDate(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  // Years 0–99 would be read as 1900–1999.
  date.setFullYear(year);
  return date;
}

/** A `Date`'s local calendar day as `YYYY-MM-DD`. */
export function fromLocalDate(date: Date): string {
  const pad = (n: number, width: number) => String(n).padStart(width, "0");
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

function utcDay(value: string): number {
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCFullYear(year);
  return date.getTime();
}

/**
 * A calendar date, or a range of them, as `locale` writes it (`5. März 2026`, `Mar 2 – 4, 2026`);
 * `undefined` for anything else. Read at UTC midnight and shown in UTC: no time zone moves it.
 */
export function formatDates(value: JsonValue | undefined, locale: string): string | undefined {
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  if (isCalendarDate(value)) return format.format(utcDay(value));
  if (isDateRange(value)) return format.formatRange(utcDay(value.start), utcDay(value.end));
  return undefined;
}
