/**
 * The site's languages and how a URL names one. Free of Node and React imports: `next.config.ts`,
 * the route handlers, the build scripts and the components share it. The design is in
 * `SUBAGENT-PLAN.md` (I-3) and, for what agents see, `docs/design/agent-readiness.md`.
 *
 * - English is the default language and keeps the addresses the site always had (`/`, `/docs/…`):
 *   an old link means what it meant. `/en/…` is accepted and redirects there for good.
 * - Every other language lives under its own prefix (`/zh`, `/zh/docs/…`).
 * - Only `/` is negotiated: a first visit whose browser prefers another language is sent to that
 *   language's home page; a language picked by hand is remembered in a cookie and wins from then on.
 *
 * Adding a language: one entry in `LOCALES` and `LOCALE_INFO`, one dictionary in `messages/`, one
 * root layout folder in `src/app/<locale>`, and translated pages under `src/content/<locale>`.
 */

export const LOCALES = ["en", "zh"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** The languages that have a URL prefix: every one but the default. */
export const PREFIXED_LOCALES: readonly Locale[] = LOCALES.filter(
  (locale) => locale !== DEFAULT_LOCALE,
);

export interface LocaleInfo {
  /** The BCP 47 tag of `<html lang>`, and the locale WeiUI's own components format with. */
  lang: string;
  /** The tag of `hreflang`: the language and its script, not a country. */
  hreflang: string;
  /** The language's own name, as its speakers write it. */
  name: string;
  /** The primary language subtag an `Accept-Language` entry starts with. */
  accept: string;
}

export const LOCALE_INFO: Readonly<Record<Locale, LocaleInfo>> = {
  en: { lang: "en", hreflang: "en", name: "English", accept: "en" },
  zh: { lang: "zh-CN", hreflang: "zh-Hans", name: "简体中文", accept: "zh" },
};

/** The cookie that holds a language picked by hand. Read by the redirect of `/` only. */
export const LOCALE_COOKIE = "wui-locale";
/** How long the pick is remembered: a year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const isLocale = (value: string | undefined): value is Locale =>
  value !== undefined && (LOCALES as readonly string[]).includes(value);

/** The language a path is in: its prefix, else the default. */
export function localeOfPath(pathname: string): Locale {
  const first = pathname.split("/")[1];
  return isLocale(first) && first !== DEFAULT_LOCALE ? first : DEFAULT_LOCALE;
}

/** A path without its language prefix: `/zh/docs/tokens` is `/docs/tokens`, `/zh` is `/`. */
export function stripLocale(pathname: string): string {
  const locale = localeOfPath(pathname);
  if (locale === DEFAULT_LOCALE) return pathname;
  const rest = pathname.slice(locale.length + 1);
  return rest === "" ? "/" : rest;
}

/**
 * The documentation: the home page and everything under `/docs`. These pages exist in every
 * language and have a Markdown twin.
 */
export function isLocalizedDocument(route: string): boolean {
  return route === "/" || route === "/docs" || route.startsWith("/docs/");
}

/** The tools that have a prefixed address in every language. The others are English only. */
export const LOCALIZED_TOOLS: readonly string[] = ["/composer", "/playground", "/themes"];

/**
 * The pages that exist in every language: the documentation and the registered tools
 * (`LOCALIZED_TOOLS`). The other tools are English only and have no prefixed address.
 */
export function isLocalizedRoute(route: string): boolean {
  return isLocalizedDocument(route) || LOCALIZED_TOOLS.includes(route);
}

/**
 * A site path in a language. `path` is unprefixed and may carry a query or a fragment; a path
 * that is not a localized page (a tool, an asset, another site) is returned as it is.
 */
export function localizePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !path.startsWith("/")) return path;
  const cut = path.search(/[?#]/);
  const route = cut === -1 ? path : path.slice(0, cut);
  const tail = cut === -1 ? "" : path.slice(cut);
  if (!isLocalizedRoute(route)) return path;
  return `/${locale}${route === "/" ? "" : route}${tail}`;
}

/** The same page in another language, from the current path (prefixed or not). */
export function switchLocalePath(pathname: string, locale: Locale): string {
  return localizePath(stripLocale(pathname), locale);
}

/**
 * The `hreflang` alternates of a localized page, as absolute URLs: one per language, and
 * `x-default` (the default language's address, which is also where a negotiated visit starts).
 */
export function alternatesOf(route: string, siteUrl: string): Record<string, string> {
  const url = (locale: Locale) => {
    const path = localizePath(route, locale);
    return `${siteUrl}${path === "/" ? "" : path}`;
  };
  return {
    ...Object.fromEntries(LOCALES.map((locale) => [LOCALE_INFO[locale].hreflang, url(locale)])),
    "x-default": url(DEFAULT_LOCALE),
  };
}

/**
 * The language an `Accept-Language` header asks for, among the site's: the supported language
 * with the highest weight, the earlier one on a tie (RFC 9110 §12.5.4). A header that names none
 * of them gets the default.
 */
export function negotiateLocale(header: string | null | undefined): Locale {
  let best: { locale: Locale; q: number } | undefined;
  for (const part of (header ?? "").split(",")) {
    const [tag = "", ...params] = part.trim().split(";");
    const primary = tag.trim().toLowerCase().split("-")[0];
    const locale = LOCALES.find((each) => LOCALE_INFO[each].accept === primary);
    if (!locale) continue;
    const weight = params.map((p) => /^\s*q\s*=\s*([0-9.]+)\s*$/i.exec(p)?.[1]).find(Boolean);
    const q = weight === undefined ? 1 : Number(weight);
    if (!(q > 0)) continue;
    if (!best || q > best.q) best = { locale, q };
  }
  return best?.locale ?? DEFAULT_LOCALE;
}

/**
 * `negotiateLocale(header) === locale`, as a regular expression a `has` condition of `next.config`
 * can hold: of the entries that name a supported language, the first names this one. A routing
 * rule cannot compare weights; browsers list languages in falling order of preference, where the
 * first supported entry is the one with the highest weight. (Next anchors the pattern, OpenNext
 * does not: it is written to work both ways.)
 */
export function acceptLanguagePattern(locale: Locale): string {
  const any = LOCALES.map((each) => caseless(LOCALE_INFO[each].accept)).join("|");
  return `^(?:\\s*(?!(?:${any})(?![a-zA-Z]))[^,]*,)*\\s*${caseless(LOCALE_INFO[locale].accept)}(?![a-zA-Z]).*$`;
}

const caseless = (text: string) =>
  [...text].map((c) => `[${c.toLowerCase()}${c.toUpperCase()}]`).join("");
