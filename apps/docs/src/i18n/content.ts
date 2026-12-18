import { existsSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_LOCALE, type Locale } from "./config";

/**
 * Where a language's translated pages are: `src/content/<locale>/docs/tokens/page.mdx` is
 * `/docs/tokens` in that language, the same tree as `src/app/(en)`. A page with no file there is
 * shown in English under the language's address, and says so (`scripts/check-i18n.ts` lists them).
 */
export const contentRoot = (appRoot = process.cwd()) => join(appRoot, "src", "content");

/** The MDX file a translation of a documentation page lives in. */
export function translationFile(route: string, locale: Locale, appRoot = process.cwd()): string {
  return join(contentRoot(appRoot), locale, ...route.split("/").filter(Boolean), "page.mdx");
}

/**
 * Whether a page has its own text in a language. The home page has no MDX: its text is the
 * dictionary (`src/i18n/messages`), which every language has in full.
 */
export function isTranslated(route: string, locale: Locale, appRoot = process.cwd()): boolean {
  if (locale === DEFAULT_LOCALE || route === "/") return true;
  return existsSync(translationFile(route, locale, appRoot));
}
