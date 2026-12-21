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
 * merged table is kept while the given strings are the same object. For a controller none of
 * whose text takes the locale's rules: it brings no formatting with it (`localized` does).
 */
export function localizedStrings<Strings extends object>(
  defaults: Strings,
  options: LocalizedOptions<Strings>,
): Omit<Localized<Strings>, "format"> {
  let given: Partial<Strings> | undefined;
  let merged = defaults;
  return {
    strings: () => {
      const own = live(options.strings);
      if (own !== given) {
        given = own;
        merged = own === undefined ? defaults : { ...defaults, ...own };
      }
      return merged;
    },
    locale: () => live(options.locale) || DEFAULT_LOCALE,
  };
}

/** `localizedStrings`, and the locale's rules: for a controller with a number, a date or a plural in its text. */
export function localized<Strings extends object>(
  defaults: Strings,
  options: LocalizedOptions<Strings>,
): Localized<Strings> {
  const text = localizedStrings(defaults, options);
  return { ...text, format: () => formatFor(text.locale()) };
}

/** The group `resolveStrings` last merged for what was given: the defaults under it, and the result. */
const resolved = /* @__PURE__ */ new WeakMap<object, readonly [defaults: object, merged: object]>();

/**
 * One group's strings as a component reads them: `given` (the provider's entries of the group, a
 * whole locale pack's or only some) over `defaults` (the group's English constant, which the
 * component imports: only its own group reaches a page). The merged group is kept while both are
 * the same objects, so a render reads the same object as the one before it.
 */
export function resolveStrings<Strings extends object>(
  defaults: Strings,
  given: Partial<Strings> | undefined,
): Strings {
  if (given === undefined) return defaults;
  const kept = resolved.get(given);
  if (kept?.[0] === defaults) return kept[1] as Strings;
  const merged = { ...defaults, ...given };
  resolved.set(given, [defaults, merged]);
  return merged;
}

/**
 * `override` over `base`, group by group: what a nested provider does with its parent's table,
 * or with its parent's overrides (a provider keeps only what it was given; each component reads
 * its group of them over its own defaults, `resolveStrings`). A group the override leaves out is
 * the base's own object.
 */
export function mergeStrings(
  base: WeiStrings,
  override: WeiStringsOverride | undefined,
): WeiStrings;
export function mergeStrings(
  base: WeiStringsOverride | undefined,
  override: WeiStringsOverride | undefined,
): WeiStringsOverride | undefined;
export function mergeStrings(
  base: WeiStringsOverride | undefined,
  override: WeiStringsOverride | undefined,
): WeiStringsOverride | undefined {
  if (override === undefined) return base;
  if (base === undefined) return override;
  const merged: Record<string, unknown> = { ...base };
  for (const group of Object.keys(override) as WeiStringGroup[]) {
    const entries = override[group];
    if (entries !== undefined) merged[group] = { ...base[group], ...entries };
  }
  return merged as WeiStringsOverride;
}
