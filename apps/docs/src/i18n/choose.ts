/**
 * Choosing a language by hand. The language switcher links to `/locale?to=<language>&from=<path>`;
 * the route answers with the cookie that remembers the choice and a redirect to the same page in
 * that language. The server sets the cookie, so the choice is remembered in every browser, with or
 * without the Cookie Store API, and no script writes a cookie.
 */
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALES,
  type Locale,
  switchLocalePath,
} from "./config";

/** The route that records a choice. */
export const CHOOSE_LOCALE_PATH = "/locale";

/** The address that records `locale` and returns to `path` (a pathname, with its query if any). */
export function chooseLocaleHref(path: string, locale: Locale): string {
  return `${CHOOSE_LOCALE_PATH}?to=${locale}&from=${encodeURIComponent(path)}`;
}

/**
 * A path of this site and nothing else: it starts with one slash, so it cannot name another host
 * (`//host`, `/\host`), and it has no control character a header could be split with.
 */
function sitePath(value: string | null): string {
  if (value === null || !/^\/(?![/\\])[^\\\p{Cc}]*$/u.test(value)) return "/";
  return value;
}

export interface LocaleChoice {
  /** Where the visitor goes: the page they were on, in the language they chose. */
  location: string;
  /** The `Set-Cookie` value, or nothing when the request names no language of the site. */
  cookie?: string;
}

/**
 * What `/locale` answers. A request that names no language of the site is sent back where it came
 * from with no cookie; a `from` that is not a path of this site becomes the home page.
 */
export function localeChoice(url: URL): LocaleChoice {
  const from = sitePath(url.searchParams.get("from"));
  const to = url.searchParams.get("to");
  const locale = LOCALES.find((each) => each === to);
  if (locale === undefined) return { location: from };
  const cut = from.indexOf("?");
  const pathname = cut === -1 ? from : from.slice(0, cut);
  const query = cut === -1 ? "" : from.slice(cut);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return {
    location: `${switchLocalePath(pathname, locale)}${query}`,
    cookie: `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax; HttpOnly${secure}`,
  };
}
