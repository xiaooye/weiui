import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { apiId, slugOf } from "./internal-links";
import { siteConfig } from "./site-config";

export interface SearchEntry {
  title: string;
  href: string;
  content: string;
  group: "Component" | "Guide" | "Page";
}

const MDX_ROOT = join(process.cwd(), "src", "app");

function walk(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) results.push(...walk(full));
    else if (entry === "page.mdx" || entry === "page.tsx") results.push(full);
  }
  return results;
}

function plain(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^import .*$/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitleAndText(raw: string): { title: string; content: string } {
  const titleMatch = raw.match(/^#\s+(.+)$/m);
  const title = titleMatch?.[1] ? titleMatch[1].trim() : "Untitled";
  return { title, content: plain(raw).slice(0, 800) };
}

/** The title a page that is not Markdown has in the site's own navigation, if it has one. */
function navigationTitle(href: string): string | undefined {
  const items: { href: string; label: string }[] = [
    ...siteConfig.primaryNav,
    ...siteConfig.sidebarGroups.flatMap((g) => [...g.items]),
  ];
  return items.find((item) => item.href === href)?.label;
}

const groupOf = (href: string): SearchEntry["group"] =>
  href.startsWith("/docs/components/") ? "Component" : href.startsWith("/docs/") ? "Guide" : "Page";

/**
 * One entry for every page, and one for every component a page documents: a page such as
 * Overlays holds Dialog, Tooltip and Popover, and a search for "Dialog" must find it, at its
 * section (the heading above its `<Runtimes>` line, or its generated API reference).
 */
export function buildSearchIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const file of walk(MDX_ROOT)) {
    const raw = readFileSync(file, "utf-8");
    const rel = relative(MDX_ROOT, dirname(file)).replace(/\\/g, "/");
    const href = rel === "" ? "/" : `/${rel}`;
    if (file.endsWith("page.tsx")) {
      const label = navigationTitle(href) ?? (href === "/" ? "Home" : href.slice(1));
      entries.push({
        title: label,
        href,
        content: `${label}: ${siteConfig.description}`,
        group: "Page",
      });
      continue;
    }
    const { title, content } = extractTitleAndText(raw);
    entries.push({ title, href, content, group: groupOf(href) });

    const sections = new Map<string, string>();
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    let heading = "";
    let fence = false;
    for (const [index, line] of lines.entries()) {
      if (/^```/.test(line)) fence = !fence;
      if (fence) continue;
      const h = /^#{2,3}\s+(.*)$/.exec(line);
      if (h?.[1]) heading = slugOf(h[1]);
      const runtimes = /<Runtimes name="([^"]+)"/.exec(line);
      if (runtimes?.[1] && heading && !sections.has(runtimes[1])) {
        const next = lines.slice(index + 1).find((l) => l.trim() !== "" && !l.startsWith("<"));
        sections.set(runtimes[1], `#${heading}\u0000${plain(next ?? "")}`);
      }
    }
    for (const match of raw.matchAll(/<ApiReference\s+component="([^"]+)"/g)) {
      const name = match[1] ?? "";
      if (!sections.has(name)) sections.set(name, `#${apiId(name)}\u0000${name} API reference`);
    }
    for (const [name, value] of sections) {
      const [anchor = "", about = ""] = value.split("\u0000");
      if (name === title) continue;
      entries.push({
        title: name,
        href: `${href}${anchor}`,
        content: about.slice(0, 300),
        group: "Component",
      });
    }
  }
  return entries;
}

export function writeSearchIndex(outPath: string): void {
  const entries = buildSearchIndex();
  mkdirSync(join(outPath, ".."), { recursive: true });
  writeFileSync(outPath, JSON.stringify(entries, null, 2));
}
