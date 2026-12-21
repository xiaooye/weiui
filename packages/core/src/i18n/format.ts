/*
 * The locale's own rules, for the strings table's functions and for every number, date and list a
 * component shows: `Intl` underneath (PluralRules, NumberFormat, DateTimeFormat, ListFormat), no
 * message-format dependency. One `WeiFormat` per locale, its formatters made when first asked for.
 */

/** A writing direction. */
export type TextDirection = "ltr" | "rtl";

/** The CLDR plural categories `Intl.PluralRules` picks from. */
export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

/** What a strings-table function is given besides its values: the locale's rules. */
export interface WeiFormat {
  /** The BCP 47 locale these rules are of. */
  readonly locale: string;
  /** The locale's writing direction. */
  readonly dir: TextDirection;
  /** A number as the locale writes it: digits, separators, and the options' style. */
  number(value: number, options?: Intl.NumberFormatOptions): string;
  /** The plural category of `count` in the locale (`"one"`, `"few"`…); `ordinal` for 1st, 2nd. */
  plural(count: number, type?: Intl.PluralRuleType): PluralCategory;
  /** Items joined as the locale joins a list: "a, b and c". */
  list(items: readonly string[], options?: Intl.ListFormatOptions): string;
  /** A date as the locale writes it. */
  date(value: Date, options?: Intl.DateTimeFormatOptions): string;
  /**
   * A span of dates as the locale writes one: "Jan 10 – 14, 2025", the parts both dates share
   * written once (`Intl.DateTimeFormat#formatRange`).
   */
  dateRange(start: Date, end: Date, options?: Intl.DateTimeFormatOptions): string;
  /** A size in bytes, in the largest unit that keeps it at least 1: "1.5 MB". */
  fileSize(bytes: number): string;
}

/** Right-to-left scripts and the languages written in them, for a runtime with no `textInfo`. */
const RTL_SCRIPTS = new Set(["Arab", "Hebr", "Thaa", "Syrc", "Nkoo", "Adlm", "Rohg", "Mand"]);
const RTL_LANGUAGES = new Set([
  "ar",
  "arc",
  "ckb",
  "dv",
  "fa",
  "ha-Arab",
  "he",
  "iw",
  "khw",
  "ks",
  "ku-Arab",
  "lrc",
  "mzn",
  "nqo",
  "pnb",
  "ps",
  "sd",
  "syr",
  "ug",
  "ur",
  "yi",
]);

/** The writing direction of `locale`: from `Intl.Locale`'s text info where the runtime has it. */
export function directionOf(locale: string): TextDirection {
  try {
    const parsed = new Intl.Locale(locale) as Intl.Locale & {
      getTextInfo?: () => { direction?: string };
      textInfo?: { direction?: string };
    };
    const info = parsed.getTextInfo?.() ?? parsed.textInfo;
    if (info?.direction === "rtl" || info?.direction === "ltr") return info.direction;
    const maximized = parsed.maximize();
    if (maximized.script !== undefined) return RTL_SCRIPTS.has(maximized.script) ? "rtl" : "ltr";
    return RTL_LANGUAGES.has(parsed.language) ? "rtl" : "ltr";
  } catch {
    return RTL_LANGUAGES.has(locale.split("-")[0] ?? "") ? "rtl" : "ltr";
  }
}

const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

/** The rules of `locale`. A locale `Intl` does not know falls back as `Intl` falls back. */
export function createFormat(locale: string): WeiFormat {
  const numbers = new Map<string, Intl.NumberFormat>();
  const dates = new Map<string, Intl.DateTimeFormat>();
  const lists = new Map<string, Intl.ListFormat>();
  const plurals = new Map<string, Intl.PluralRules>();
  const cached = <T>(map: Map<string, T>, options: object | undefined, make: () => T): T => {
    const key = options === undefined ? "" : JSON.stringify(options);
    let made = map.get(key);
    if (made === undefined) {
      made = make();
      map.set(key, made);
    }
    return made;
  };
  const number = (value: number, options?: Intl.NumberFormatOptions) =>
    cached(numbers, options, () => new Intl.NumberFormat(locale, options)).format(value);
  return {
    locale,
    dir: directionOf(locale),
    number,
    plural: (count, type = "cardinal") =>
      cached(plurals, { type }, () => new Intl.PluralRules(locale, { type })).select(
        count,
      ) as PluralCategory,
    list: (items, options) =>
      cached(
        lists,
        options,
        () => new Intl.ListFormat(locale, options ?? { type: "conjunction" }),
      ).format(items),
    date: (value, options) =>
      cached(dates, options, () => new Intl.DateTimeFormat(locale, options)).format(value),
    dateRange: (start, end, options) =>
      cached(dates, options, () => new Intl.DateTimeFormat(locale, options)).formatRange(
        start,
        end,
      ),
    fileSize: (bytes) => {
      let unit = 0;
      let size = bytes;
      while (size >= 1024 && unit < UNITS.length - 1) {
        size /= 1024;
        unit += 1;
      }
      return number(size, {
        style: "unit",
        unit: UNITS[unit],
        unitDisplay: unit === 0 ? "long" : "short",
        maximumFractionDigits: unit === 0 ? 0 : 1,
      });
    },
  };
}

const formats = new Map<string, WeiFormat>();

/** The rules of `locale`, made once per locale and kept. */
export function formatFor(locale: string): WeiFormat {
  let format = formats.get(locale);
  if (format === undefined) {
    format = createFormat(locale);
    formats.set(locale, format);
  }
  return format;
}
