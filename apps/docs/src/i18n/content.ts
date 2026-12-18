import { existsSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_LOCALE, LOCALIZED_TOOLS, type Locale } from "./config";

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
 * The page file of a tool in a language: `src/app/zh/themes/page.tsx` is `/zh/themes`. A tool's text
 * is the dictionary, not MDX; it is in a language when the language's root layout has a page for it.
 */
export function toolPageFile(route: string, locale: Locale, appRoot = process.cwd()): string {
  return join(appRoot, "src", "app", locale, ...route.split("/").filter(Boolean), "page.tsx");
}

/**
 * Whether a page has its own text in a language. The home page has no MDX: its text is the
 * dictionary (`src/i18n/messages`), which every language has in full. A localized tool
 * (`LOCALIZED_TOOLS`) is translated where the language has a page for it (`toolPageFile`).
 */
export function isTranslated(route: string, locale: Locale, appRoot = process.cwd()): boolean {
  if (locale === DEFAULT_LOCALE || route === "/") return true;
  if (LOCALIZED_TOOLS.includes(route)) return existsSync(toolPageFile(route, locale, appRoot));
  return existsSync(translationFile(route, locale, appRoot));
}
