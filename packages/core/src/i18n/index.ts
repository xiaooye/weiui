/*
 * Built-in text, one mechanism for every runtime: the strings table (`./strings`), the locale's
 * rules (`./format`), and how a controller reads both. A controller with text takes two options,
 * `locale` and `strings` (its group's entries over the English defaults), and asks `localized`
 * for them each time it renders: a runtime's provider passes accessors, so a change of locale
 * reaches a controller made before it.
 */
import { type Live, live } from "../controllers/shared";
import { formatFor, type WeiFormat } from "./format";
import {
  DEFAULT_LOCALE,
  type WeiStringGroup,
  type WeiStrings,
  type WeiStringsOverride,
} from "./strings";

export * from "./format";
export * from "./strings";

/** The two options every controller with built-in text takes. */
export interface LocalizedOptions<Strings> {
  /** The BCP 47 locale its numbers, dates and plurals follow. @default "en-US" */
  locale?: Live<string | undefined>;
  /** Its strings over the English defaults: a provider's, then the owner's own. */
  strings?: Live<Partial<Strings> | undefined>;
}

/** A controller's text, read when asked. */
export interface Localized<Strings> {
  /** The group's strings: the given ones over the defaults. */
  strings(): Strings;
  /** The locale's rules. */
  format(): WeiFormat;
  /** The locale. */
  locale(): string;
}

/**
 * The strings and the locale a controller renders with, read from its options when asked. The
 * merged table is kept while the given strings are the same object.
 */
export function localized<Strings extends object>(
  defaults: Strings,
  options: LocalizedOptions<Strings>,
): Localized<Strings> {
  let given: Partial<Strings> | undefined;
  let merged = defaults;
  const locale = () => live(options.locale) || DEFAULT_LOCALE;
  return {
    strings: () => {
      const own = live(options.strings);
      if (own !== given) {
        given = own;
        merged = own === undefined ? defaults : { ...defaults, ...own };
      }
      return merged;
    },
    format: () => formatFor(locale()),
    locale,
  };
}

/**
 * `override` over `base`, group by group: what a nested provider does with its parent's table.
 * A group the override leaves out is the base's own object.
 */
export function mergeStrings(
  base: WeiStrings,
  override: WeiStringsOverride | undefined,
): WeiStrings {
  if (override === undefined) return base;
  const merged: Record<string, unknown> = { ...base };
  for (const group of Object.keys(override) as WeiStringGroup[]) {
    const entries = override[group];
    if (entries !== undefined) merged[group] = { ...base[group], ...entries };
  }
  return merged as unknown as WeiStrings;
}
