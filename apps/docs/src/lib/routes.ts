import { readdirSync } from "node:fs";
import { join } from "node:path";

const PAGE_FILE = /^page\.(mdx|tsx)$/;
/** `(group)`: a folder that organises routes without adding a URL segment. */
const ROUTE_GROUP = /^\(.*\)$/;
/** `_private`, `@slot`, `[param]`: folders with no single URL of their own. */
const NO_URL = /^[_@[]/;

/**
 * Every page the site serves, as URL paths (`/`, `/docs/tokens`), sorted. Read from the App Router
 * tree itself, so a new page is in the sitemap without a list kept by hand.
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
  walk(appDir, []);
  return routes.sort();
}
