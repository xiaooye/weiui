import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isLocalizedRoute, type Locale, localizePath, PREFIXED_LOCALES } from "../i18n/config";

const PAGE_FILE = /^page\.(mdx|tsx)$/;
/** `(group)`: a folder that organises routes without adding a URL segment. */
const ROUTE_GROUP = /^\(.*\)$/;
/** `_private`, `@slot`, `[param]`: folders with no single URL of their own. */
const NO_URL = /^[_@[]/;

/**
 * Every page the site serves in its default language, as URL paths (`/`, `/docs/tokens`), sorted.
 * Read from the App Router tree itself, so a new page is in the sitemap without a list kept by
 * hand. A language's own folder (`src/app/zh`) holds no pages of its own: it renders these
 * (`localizedRoutes`).
 */
export function listRoutes(appDir: string): string[] {
  const routes: string[] = [];
  const walk = (dir: string, segments: string[]): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && PAGE_FILE.test(entry.name)) {
        routes.push(`/${segments.join("/")}`);
      } else if (entry.isDirectory() && !NO_URL.test(entry.name)) {
        const next = ROUTE_GROUP.test(entry.name) ? segments : [...segments, entry.name];
        walk(join(dir, entry.name), next);
      }
    }
  };
  for (const entry of readdirSync(appDir, { withFileTypes: true })) {
    if (entry.isFile() && PAGE_FILE.test(entry.name)) routes.push("/");
    else if (
      entry.isDirectory() &&
      !NO_URL.test(entry.name) &&
      !(PREFIXED_LOCALES as readonly string[]).includes(entry.name)
    )
      walk(join(appDir, entry.name), ROUTE_GROUP.test(entry.name) ? [] : [entry.name]);
  }
  return routes.sort();
}

/** The pages that exist in every language (the home page and the documentation), unprefixed. */
export function localizableRoutes(routes: readonly string[]): string[] {
  return routes.filter(isLocalizedRoute);
}

/** A language's addresses for those pages: `/zh`, `/zh/docs/tokens`. */
export function localizedRoutes(routes: readonly string[], locale: Locale): string[] {
  return localizableRoutes(routes).map((route) => localizePath(route, locale));
}
