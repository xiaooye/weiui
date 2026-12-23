import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { listRoutes } from "./routes";

/**
 * The internal links of the site, and whether each resolves: the route table (`listRoutes`) says
 * which paths are pages, `public/` which are files, and a page's own headings (and `id`s) which
 * anchors exist. Used by the link test; nothing here runs in the site.
 */

export interface LinkIssue {
  /** The page the link is on: `/docs/components/button`. */
  from: string;
  href: string;
  reason: string;
}

/** The slug `rehype-slug` gives a heading: lowercase, punctuation dropped, spaces as hyphens. */
export function slugOf(heading: string): string {
  return (
    heading
      // A code span is text: `<Field>` in one is not a tag to drop.
      .replace(/`([^`]*)`/g, (_, code: string) => code.replace(/[<>]/g, ""))
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .split(/<[^<>]+>/)
      .join("")
      .replace(/[*_]/g, "")
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
      .replace(/\s/g, "-")
  );
}

/** `DataTable` as the id `ApiReference` gives its section: `data-table-api`. */
export const apiId = (name: string) =>
  `${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}-api`;

/**
 * The Markdown headings of a page's source, in order, each with the id `rehype-slug` gives it
 * (de-duplicated as the slugger does: `props`, `props-1`). A translation's headings take these
 * ids by position (`rehype-translated-ids`), so an anchor is the same in every language.
 */
export function headingIdsOf(source: string): { level: number; id: string }[] {
  return headingsWithLines(source).map(({ level, id }) => ({ level, id }));
}

/** Zero-based source lines let the registry quote the section that owns each rendered id. */
export function headingsWithLines(source: string) {
  const headings: { level: number; id: string; line: number }[] = [];
  const seen = new Map<string, number>();
  let fence = false;
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    if (/^```/.test(line)) fence = !fence;
    if (fence) continue;
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading?.[1] === undefined || heading[2] === undefined) continue;
    const base = slugOf(heading[2]);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    headings.push({
      level: heading[1].length,
      id: count === 0 ? base : `${base}-${count}`,
      line: index,
    });
  }
  return headings;
}

/** The anchors a page's source defines: its headings (de-duplicated as the slugger does), `id`s and generated ids. */
export function anchorsOf(source: string): Set<string> {
  const anchors = new Set<string>(headingIdsOf(source).map((heading) => heading.id));
  for (const match of source.matchAll(/\bid=["']([^"']+)["']/g))
    if (match[1]) anchors.add(match[1]);
  for (const match of source.matchAll(/<ApiReference\s+component="([^"]+)"/g))
    if (match[1]) anchors.add(apiId(match[1]));
  return anchors;
}

/**
 * The internal hrefs written in a page's source: Markdown links and `href` attributes, outside
 * code. An href handed to a function (`href={localized("/docs")}`, the link in the reader's
 * language) counts as the path it is given.
 */
export function hrefsOf(source: string): string[] {
  const text = source
    .replace(/\r\n/g, "\n")
    .replace(/^```[\s\S]*?^```/gm, "")
    .replace(/`[^`\n]*`/g, "");
  const found: string[] = [];
  for (const match of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g))
    if (match[1]) found.push(match[1]);
  for (const match of text.matchAll(
    /\bhref=(?:"([^"]+)"|'([^']+)'|\{"([^"]+)"\}|\{\w+\("([^"]+)"\)\})/g,
  ) as Iterable<RegExpMatchArray>) {
    const value = match[1] ?? match[2] ?? match[3] ?? match[4];
    if (value) found.push(value);
  }
  return found.filter((href) => /^(\/(?!\/)|\.{1,2}\/|#)/.test(href));
}

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return pageFiles(full);
    return /^page\.(mdx|tsx)$/.test(name) ? [full] : [];
  });
}

/** Every internal link of every page that does not resolve to a page, a public file or a heading. */
export function findLinkIssues(
  appDir: string,
  publicDir: string,
  extra: { from: string; href: string }[] = [],
  /** Files the build writes under public/ (they may not exist yet in a fresh checkout). */
  builtFiles: readonly string[] = [],
): LinkIssue[] {
  const routes = new Set(listRoutes(appDir));
  const urlOf = (file: string) =>
    `/${relative(appDir, dirname(file)).replace(/\\/g, "/")}`.replace(/\/$/, "") || "/";
  const sources = new Map<string, string>();
  for (const file of pageFiles(appDir)) sources.set(urlOf(file) || "/", readFileSync(file, "utf8"));
  // Route handlers that are not pages but answer a URL (robots.txt, sitemap.xml).
  const handlers = new Set(["/robots.txt", "/sitemap.xml", ...builtFiles]);
  const issues: LinkIssue[] = [];
  const check = (from: string, href: string): void => {
    let target = href;
    if (target.startsWith("#")) target = `${from}${target}`;
    else if (target.startsWith("./") || target.startsWith("../")) {
      const base = from.endsWith("/") ? from : `${from}/`;
      target =
        new URL(target, `http://x${base}`).pathname +
        (target.includes("#") ? target.slice(target.indexOf("#")) : "");
    }
    const [pathAndQuery = "", fragment] = target.split("#");
    const path = (pathAndQuery.split("?")[0] ?? "").replace(/(?<=.)\/$/, "");
    const isPage = routes.has(path);
    const isFile = existsSync(join(publicDir, path)) && statSync(join(publicDir, path)).isFile();
    if (!isPage && !isFile && !handlers.has(path)) {
      issues.push({ from, href, reason: "no page or file at that path" });
      return;
    }
    if (fragment && isPage) {
      const source = sources.get(path);
      if (source !== undefined && !anchorsOf(source).has(decodeURIComponent(fragment)))
        issues.push({ from, href, reason: `no heading or id "${fragment}" on ${path}` });
    }
  };
  for (const [from, source] of sources) for (const href of hrefsOf(source)) check(from, href);
  for (const link of extra) check(link.from, link.href);
  return issues;
}
