import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { DEFAULT_LOCALE, type Locale, localizePath } from "../i18n/config";
import { navLabel } from "../i18n/format";
import { messagesOf } from "../i18n/index";
import { apiId, headingIdsOf, slugOf } from "./internal-links";
import { siteConfig } from "./site-config";

export interface SearchEntry {
  title: string;
  href: string;
  content: string;
  /** The localized component heading and search terms from its English counterpart. */
  localName?: string;
  keywords?: string[];
  /** Keep passages with the page so the command palette still lists one item per guide. */
  sections?: { id: string; title: string; content: string }[];
  group: "Component" | "Guide" | "Page";
}

const MDX_ROOT = join(process.cwd(), "src", "app", "(en)");

function walk(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      // `[...rest]` is the not-found route, `_x` a private folder: neither is a page.
      if (!/^[_[@]/.test(entry)) results.push(...walk(full));
    } else if (entry === "page.mdx" || entry === "page.tsx") results.push(full);
  }
  return results;
}

function plain(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^import .*$/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]\n]+)\]\([^)\n]+\)/g, "$1")
    .replace(/[#*`]/g, "")
    .replaceAll("|", " ")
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
 * section. Prefer an explicit Runtimes marker, then the component's own heading
 * and introduction, falling back to its generated API reference.
 */
export function buildSearchIndex(
  locale: Locale = DEFAULT_LOCALE,
  renderText: (raw: string, locale: Locale) => string = (raw) => raw,
): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const messages = messagesOf(locale);
  // A language's index holds its own addresses: `/zh/docs/tokens`; a tool keeps its one address.
  const localized = (path: string) => localizePath(path, locale);
  for (const page of walk(MDX_ROOT)) {
    const rel = relative(MDX_ROOT, dirname(page)).replace(/\\/g, "/");
    const route = rel === "" ? "/" : `/${rel}`;
    const href = localized(route);
    if (page.endsWith("page.tsx")) {
      const label =
        locale === DEFAULT_LOCALE
          ? (navigationTitle(route) ?? (route === "/" ? "Home" : route.slice(1)))
          : (navLabel(messages, route) ??
            (route === "/" ? messages.breadcrumbs.home : route.slice(1)));
      entries.push({
        title: label,
        href,
        content: `${label}: ${messages.site.description}`,
        group: "Page",
      });
      continue;
    }
    // The language's own text of the page where it has one, else the English page.
    const translation = join(
      process.cwd(),
      "src",
      "content",
      locale,
      ...route.split("/").filter(Boolean),
      "page.mdx",
    );
    const file = locale !== DEFAULT_LOCALE && existsSync(translation) ? translation : page;
    const raw = readFileSync(file, "utf-8");
    const { title, content } = extractTitleAndText(renderText(raw, locale));
    const entry: SearchEntry = { title, href, content, group: groupOf(route) };
    entries.push(entry);

    const sections = new Map<string, string>();
    const namedSections = new Map<string, { id: string; start: number }>();
    const localNames = new Map<string, string>();
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    // A translation's headings have the English page's ids, by position (`rehype-translated-ids`).
    const ids = headingIdsOf(readFileSync(page, "utf-8"));
    const passages: { id: string; title: string; start: number }[] = [];
    let seen = 0;
    let heading = "";
    let fence = false;
    for (const [index, line] of lines.entries()) {
      if (/^```/.test(line)) fence = !fence;
      if (fence) continue;
      const diagnostic = /^<h2 id="(wui\d+)">(WUI\d+)<\/h2>/.exec(line);
      if (diagnostic?.[1] && diagnostic[2]) {
        passages.push({ id: diagnostic[1], title: diagnostic[2], start: index });
      }
      const h = /^(#{1,6})\s+(.*)$/.exec(line);
      if (h?.[1] && h[2]) {
        const id = ids[seen++]?.id ?? slugOf(h[2]);
        const label = /^([^（）]+)（([A-Za-z][A-Za-z0-9]*)）$/.exec(h[2]);
        if (label?.[1] && label[2]) localNames.set(label[2], label[1].trim());
        if (h[1].length === 2 || h[1].length === 3) {
          heading = id;
          const name = label?.[2] ?? h[2].trim();
          if (!namedSections.has(name)) namedSections.set(name, { id, start: index + 1 });
        }
        if (h[1].length === 2 && entry.group === "Guide" && id) {
          passages.push({ id, title: plain(h[2]), start: index });
        }
      }
      const runtimes = /<Runtimes name="([^"]+)"/.exec(line);
      if (runtimes?.[1] && heading && !sections.has(runtimes[1])) {
        const next = lines.slice(index + 1).find((l) => l.trim() !== "" && !l.startsWith("<"));
        sections.set(runtimes[1], `#${heading}\u0000${plain(next ?? "")}`);
      }
    }
    if (passages.length) {
      entry.sections = passages.flatMap(({ id, title, start }, i) => {
        const end = passages[i + 1]?.start;
        const text = plain(renderText(lines.slice(start + 1, end).join("\n"), locale));
        return title && text ? [{ id, title, content: text.slice(0, 1000) }] : [];
      });
    }
    for (const match of raw.matchAll(/<ApiReference\s+component="([^"]+)"/g)) {
      const name = match[1] ?? "";
      if (sections.has(name)) continue;
      // A section such as Form can document a component without a Runtimes line.
      const section = namedSections.get(name);
      const intro =
        section &&
        lines
          .slice(section.start)
          .find((line) => line.trim())
          ?.trim();
      if (section && intro && !/^(?:#|<|```|---)/.test(intro)) {
        sections.set(name, `#${section.id}\u0000${plain(intro)}`);
      } else {
        sections.set(name, `#${apiId(name)}\u0000${name} API reference`);
      }
    }
    for (const [name, value] of sections) {
      const [anchor = "", about = ""] = value.split("\u0000");
      if (name === title) continue;
      entries.push({
        title: name,
        localName: localNames.get(name),
        href: `${href}${anchor}`,
        content: about.slice(0, 300),
        group: "Component",
      });
    }
  }
  return entries;
}
