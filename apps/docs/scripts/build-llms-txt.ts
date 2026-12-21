import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { DIAGNOSTIC_CODES } from "@weiui/core";
import { publicText } from "@weiui/core/distribution";
import { componentRegistry } from "@weiui/core/registry";
import {
  componentFacts,
  IMPORT_SUBPATHS,
  renderSpec,
} from "../../../packages/mcp/src/component-facts";
import { buildDocs } from "../../../packages/mcp/src/docs-build";
import { describeServer } from "../../../packages/mcp/src/http";
import { buildRegistryRecords } from "./build-registry";
import { STATIC_ENDPOINTS } from "./build-static-endpoints";
import { publicFacts, releaseSummary } from "./public-facts";

// `src` is CommonJS under tsx and this folder an ES-module scope: take the exports from either shape.
const from = <T>(mod: T): T => (mod as unknown as { default?: T }).default ?? mod;
const { comparisonMarkdown } = from(await import("../src/lib/library-comparison"));
const { AGENT_PATHS } = from(await import("../src/lib/agent-readiness"));
const { LOCALE_INFO, PREFIXED_LOCALES, DEFAULT_LOCALE } = from(await import("../src/i18n/config"));
const { messagesOf } = from(await import("../src/i18n/index"));
const { RUNTIME_LABEL, RUNTIMES, runtimeText } = from(await import("../src/lib/runtime-text"));
const { describeRuntimes, runtimeCount, runtimeNames, reactOnlyNames } =
  runtimeText(componentRegistry);
type Locale = import("../src/i18n/config").Locale;

/**
 * Build `llms.txt` (short index) and `llms-full.txt` (inlined docs) per
 * https://llmstxt.org. Runs at docs build time; regenerated from the MDX
 * source, so it cannot drift from the docs site.
 */
export interface BuildLlmsTxtOptions {
  /** Directory to emit the two files into (will be created). */
  outDir: string;
  /** Absolute URL root for generated links (e.g. "https://ui.wei-dev.com"). */
  siteUrl: string;
  /** The MCP server's tool names, as `tools/list` gives them; without them the line names none. */
  mcpTools?: readonly string[];
}

export interface DocPage {
  title: string;
  description: string;
  body: string;
  /** Docs-relative URL path, e.g. "/docs/components/button". */
  href: string;
  kind: "component" | "foundation" | "guide";
  /** The components whose docs this page holds, by registry name. */
  covers: string[];
  /** The BCP 47 tag of the text, on a page under a language's prefix. English pages leave it out. */
  lang?: string;
  /** On a page under a language's prefix that has no translation: the English page whose text this is. */
  untranslatedFrom?: string;
}

const DOCS_ROOT = join(process.cwd(), "src", "app", "(en)", "docs");

/** Foundation-style guide slugs we want to surface explicitly. */
const FOUNDATION_SLUGS = new Set([
  "colors",
  "typography",
  "tokens",
  "accessibility",
  "installation",
  "getting-started",
  "migration",
  "cli",
  "changelog",
  "ai-guide",
  "theming",
  "ai-components",
  "accessibility-statement",
  "browser-support",
]);

function walk(dir: string): string[] {
  const results: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) results.push(...walk(full));
    else if (entry === "page.mdx") results.push(full);
  }
  return results;
}

function extractTitle(raw: string): string {
  const match = raw.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim() ?? "Untitled";
}

/** First prose paragraph after the H1 — used as the short description. */
function extractDescription(raw: string): string {
  const withoutFrontmatter = raw.replace(/^---[\s\S]*?---\n/, "");
  const withoutImports = withoutFrontmatter.replace(/^import\s+[^\n]*$/gm, "");
  const lines = withoutImports.split(/\r?\n/);
  let sawH1 = false;
  const buffer: string[] = [];
  for (const line of lines) {
    if (!sawH1) {
      if (/^#\s+/.test(line)) sawH1 = true;
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === "") {
      if (buffer.length > 0) break;
      continue;
    }
    if (trimmed.startsWith("#")) break;
    if (/^<[A-Z]/.test(trimmed)) continue; // skip JSX component lines
    if (/^```/.test(trimmed)) break;
    buffer.push(trimmed);
  }
  return buffer
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();
}

/** A fenced code block, whole: its text is code, not MDX, and stays as written. */
const FENCE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Keep the same registry facts in the index, Markdown and rendered page. */
function runtimeProse(text: string, locale: Locale) {
  const t = messagesOf(locale).runtimes;
  return text
    .replace(/<tbody>\s*\{Object\.entries\(DIAGNOSTIC_CODES\)\.map[\s\S]*?<\/tbody>/g, () => {
      const rows = Object.entries(DIAGNOSTIC_CODES).map(
        ([code, summary]) =>
          `<tr><td><a href="#${code.toLowerCase()}">${code}</a></td><td lang="en">${escapeHtml(summary)}</td></tr>`,
      );
      return ["<tbody>", ...rows, "</tbody>"].join("\n");
    })
    .replace(/\{DIAGNOSTIC_CODES\.(WUI\d+)\}/g, (_, code: string) => {
      if (!Object.hasOwn(DIAGNOSTIC_CODES, code)) throw new Error(`Unknown diagnostic ${code}`);
      return escapeHtml(DIAGNOSTIC_CODES[code as keyof typeof DIAGNOSTIC_CODES]);
    })
    .replace(/<RuntimeCoverage\b([^>]*)\/>/g, (_, attrs: string) =>
      runtimeCount(
        locale,
        RUNTIMES.find((key) => attrs.includes(`runtime="${key}"`)),
        attrs.includes('form="of-total"') ? "of-total" : "count",
      ),
    )
    .replace(/<RuntimeList\b([^>]*)\/>/g, (_, attrs: string) =>
      runtimeNames(
        locale,
        RUNTIMES.find((key) => attrs.includes(`runtime="${key}"`)),
      ),
    )
    .replace(/<PackageManagerTabs command="([^"\r\n]+)"\s*\/>/g, (_, command: string) =>
      ["```sh", publicText(`npm install ${command}`), "```"].join("\n"),
    )
    .replace(/<LibraryComparison\s*\/>/g, () => comparisonMarkdown(locale))
    .replace(/<ReactOnlyList\s*\/>/g, () => reactOnlyNames(locale))
    .replace(
      /<Runtimes name="([^"]+)"\s*\/>/g,
      (_, name: string) => describeRuntimes(name, locale) ?? "",
    )
    .replace(/<RuntimeMatrix\s*\/>/g, () => {
      const columns = [
        t.component,
        t.class,
        t.status,
        ...RUNTIMES.map((key) => RUNTIME_LABEL[key]),
      ];
      return [
        columns,
        columns.map(() => "---"),
        ...componentRegistry.map((entry) => [
          entry.name,
          entry.portability,
          entry.status,
          ...RUNTIMES.map((key) => (entry.frameworks[key] ? t.yes : "—")),
        ]),
      ]
        .map((row) => `| ${row.join(" | ")} |`)
        .join("\n");
    });
}

/** Strip MDX-specific JSX + imports so the body is plain markdown; fenced code is left alone. */
export function stripMdxJsx(raw: string, locale: Locale): string {
  const prose = (text: string) =>
    runtimeProse(text, locale)
      // Drop `import ... from "...";` lines.
      .replace(/^import\s+[^\n]*$/gm, "")
      // Drop multi-line `<Preview ...>...</Preview>` blocks (including
      // attributes that span multiple lines).
      .replace(/<Preview\b[\s\S]*?<\/Preview>/g, "")
      .replace(/<ComponentPreview\b[\s\S]*?<\/ComponentPreview>/g, "")
      // Drop any remaining self-closing JSX tags (`<Foo ... />`).
      .replace(/<[A-Z][A-Za-z0-9]*(?:\s[^<>]*?)?\/>/g, "")
      // Drop single-line `<Component ...>` / `</Component>` bracket noise for
      // capitalized tags the MDX compiler would render as React components.
      .replace(/<\/?[A-Z][A-Za-z0-9]*(?:\s[^<>]*)?>/g, "");
  let out = "";
  let last = 0;
  for (const fence of raw.matchAll(FENCE)) {
    out += prose(raw.slice(last, fence.index)) + fence[0];
    last = fence.index + fence[0].length;
  }
  out += prose(raw.slice(last));
  // Collapse runs of blank lines.
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

/** The components a docs page is the source of: its own, or each `## Name` section of a grouped page. */
function coveredComponents(raw: string, segments: string[]): string[] {
  if (segments[0] !== "components" || segments.length !== 2) return [];
  const page = (segments[1] ?? "").replace(/-/g, "");
  return buildRegistryRecords()
    .map((record) => record.name)
    .filter(
      (name) => name.toLowerCase() === page || new RegExp(`^##\\s+${name}\\s*$`, "m").test(raw),
    );
}

/**
 * Every documentation page, read from its MDX source, sorted by URL: the English pages, or with
 * `root` another tree of the same shape (a language's translations, `src/content/<locale>/docs`).
 */
export function readDocs(root = DOCS_ROOT, locale: Locale = DEFAULT_LOCALE): DocPage[] {
  const files = walk(root);
  const pages: DocPage[] = [];
  for (const file of files) {
    const raw = readFileSync(file, "utf-8");
    const rel = relative(root, file)
      .replace(/\\/g, "/")
      .replace(/(^|\/)page\.mdx$/, "");
    const href = rel === "" ? "/docs" : `/docs/${rel}`;
    const title = extractTitle(raw);
    const description = runtimeProse(extractDescription(raw), locale);
    const body = stripMdxJsx(raw, locale);
    const segments = rel === "" ? [] : rel.split("/");
    const isComponent = segments[0] === "components" && segments.length === 2;
    const isFoundation = segments.length === 1 && FOUNDATION_SLUGS.has(segments[0] ?? "");
    const kind: DocPage["kind"] = isComponent ? "component" : isFoundation ? "foundation" : "guide";
    pages.push({ title, description, body, href, kind, covers: coveredComponents(raw, segments) });
  }
  return pages.sort((a, b) => a.href.localeCompare(b.href));
}

/**
 * The documentation as a language's addresses serve it: every English page under the prefix
 * (`/zh/docs/tokens`), with the translation's text where `src/content/<locale>` has one, and
 * the English text, marked as such, where it has none.
 */
export function readLocalizedDocs(locale: Locale, english = readDocs()): DocPage[] {
  const translated = new Map(
    readDocs(join(process.cwd(), "src", "content", locale, "docs"), locale).map((page) => [
      page.href,
      page,
    ]),
  );
  // A link to a documentation page stays inside the language, as it does on the HTML page.
  const inLanguage = (body: string) => {
    const links = (text: string) => text.replace(/\]\(\/docs(?=[/)#])/g, `](/${locale}/docs`);
    let out = "";
    let last = 0;
    for (const fence of body.matchAll(FENCE)) {
      out += links(body.slice(last, fence.index)) + fence[0];
      last = fence.index + fence[0].length;
    }
    return out + links(body.slice(last));
  };
  return english.map((page) => {
    const own = translated.get(page.href);
    const href = `/${locale}${page.href}`;
    return own
      ? {
          ...own,
          href,
          kind: page.kind,
          covers: page.covers,
          body: inLanguage(own.body),
          description: inLanguage(own.description),
          lang: LOCALE_INFO[locale].lang,
        }
      : {
          ...page,
          href,
          body: inLanguage(page.body),
          lang: LOCALE_INFO[DEFAULT_LOCALE].lang,
          untranslatedFrom: page.href,
        };
  });
}

/** What a language's own llms.txt says around its list of pages. Chinese, for Chinese-reading agents. */
const LOCALIZED_INDEX: Record<string, { summary: string; translated: string; rest: string }> = {
  zh: {
    summary:
      "WeiUI 是以 WCAG 2.2 AA 为目标的 AI 原生组件库，为 React、Vue、Svelte 和 Web Components 提供组件。可单独采用设计令牌、纯 CSS 或 React Headless。AI 组件覆盖流式输出、引用、工具调用和人工审批。",
    translated: "已翻译的页面",
    rest: "其余页面尚未翻译：在 /zh 下访问时显示英文原文并注明，Markdown 版的 front matter 里是 `lang: en`。完整索引：",
  },
};

/** A language's llms.txt: its translated pages, and where the complete (English) index is. */
export function renderLocalizedIndex(locale: Locale, pages: DocPage[], siteUrl: string): string {
  const text = LOCALIZED_INDEX[locale];
  if (!text) throw new Error(`No llms.txt text for ${locale}: add it to LOCALIZED_INDEX`);
  const own = pages.filter((page) => page.untranslatedFrom === undefined);
  return [
    `# WeiUI（${LOCALE_INFO[locale].name}）`,
    "",
    `> ${text.summary}`,
    "",
    ...releaseSummary(siteUrl, true),
    "",
    `[为什么选择 WeiUI](${siteUrl}/zh/docs/why-weiui.md) · [组件总览](${siteUrl}/zh/docs/components.md) · [无障碍支持范围](${siteUrl}/zh/docs/accessibility-statement.md) · [AI 组件](${siteUrl}/zh/docs/ai-components.md)`,
    "",
    `## ${text.translated}（${own.length} / ${pages.length}）`,
    "",
    ...own.map(
      (page) =>
        `- [${page.title}](${siteUrl}${page.href}.md)${page.description ? ` — ${page.description}` : ""}`,
    ),
    "",
    `${own.length < pages.length ? text.rest : "完整索引与组件规格见 "}[llms.txt](${siteUrl}/llms.txt)、[llms-full.txt](${siteUrl}/llms-full.txt)。`,
    "",
  ].join("\n");
}

/** The lines of the English llms.txt that say which other languages the site has. */
function otherLanguages(pages: DocPage[], siteUrl: string): string[] {
  if (PREFIXED_LOCALES.length === 0) return [];
  const out = ["## Other languages", ""];
  for (const locale of PREFIXED_LOCALES) {
    const localized = readLocalizedDocs(locale, pages);
    const own = localized.filter((page) => page.untranslatedFrom === undefined).length;
    out.push(
      `- ${LOCALE_INFO[locale].name} (\`${LOCALE_INFO[locale].lang}\`): ${siteUrl}/${locale} — the same pages under \`/${locale}\`, ${own} of ${localized.length} translated so far (the rest show the English text and say so); its index: [${locale}/llms.txt](${siteUrl}/${locale}/llms.txt); a page's Markdown: \`/${locale}/docs/<page>.md\``,
    );
  }
  out.push("");
  return out;
}

/** What each bundled offline file is, for the index the CLI's `docs` command and the MCP resources serve. */
function offlineDocsSection(): string[] {
  const names = [...buildDocs().keys()].sort();
  const components = names.filter((name) => name.startsWith("components/"));
  const others = names.filter((name) => !name.startsWith("components/"));
  const out = [
    "## Offline Markdown",
    "",
    `The command-line tool bundles one Markdown file per component and a few guides: no network needed. Print one with \`npx weiui docs <name>\`; the MCP server serves the same files as \`weiui://docs/...\` resources.`,
    "",
  ];
  for (const name of others) {
    const id = name.replace(/\.md$/, "");
    out.push(`- \`npx weiui docs ${id}\` (${name})`);
  }
  out.push(
    "",
    `Components (${components.length}), each \`npx weiui docs <Name>\` (\`components/<Name>.md\`):`,
    "",
  );
  out.push(
    components.map((name) => name.replace(/^components\//, "").replace(/\.md$/, "")).join(", "),
  );
  out.push("");
  return out;
}

function renderSmall(pages: DocPage[], siteUrl: string, mcpTools: readonly string[]): string {
  const components = pages.filter((p) => p.kind === "component");
  const foundations = pages.filter((p) => p.kind === "foundation");
  const guides = pages.filter((p) => p.kind === "guide" && p.href !== "/docs");
  const runtimeStarts = guides.filter((p) => p.href.startsWith("/docs/getting-started/"));
  const otherGuides = guides.filter(
    (p) => p.href !== "/docs/why-weiui" && !p.href.startsWith("/docs/getting-started/"),
  );
  const line = (page: DocPage) => {
    const desc = page.description ? ` — ${page.description}` : "";
    return `- [${page.title}](${siteUrl}${page.href})${desc}`;
  };
  const out: string[] = [];

  out.push("# WeiUI");
  out.push("");
  out.push(
    "> WeiUI is an AI-native component library for React, Vue, Svelte and Web Components. It targets WCAG 2.2 AA. Adopt design tokens, plain CSS or React Headless independently. AI components cover streaming responses, citations, tool calls and human approval. Licensed under BSD-3-Clause-Attribution. Redistributions must retain the WeiUI acknowledgment in LICENSE.",
  );
  out.push("");
  out.push(...releaseSummary(siteUrl));
  out.push("## Getting started");
  out.push("");
  out.push(
    `- [Why WeiUI?](${siteUrl}/docs/why-weiui) — accessibility, UI layers and AI-native workflows`,
  );
  out.push(`- [Installation](${siteUrl}/docs/installation)`);
  out.push(`- [Quick start](${siteUrl}/docs/getting-started)`);
  for (const page of runtimeStarts) out.push(line(page));
  out.push(`- [Component overview](${siteUrl}/docs/components)`);
  out.push("");
  out.push("## Import rules");
  out.push("");
  out.push(
    '- React: `import { Button } from "@weiui/react"`; Vue: `@weiui/vue`; Svelte: `@weiui/svelte`; Web Components: `@weiui/elements`. One package, every runtime a subpath.',
  );
  out.push(
    '- Styles: `import "@weiui/tokens/tokens.css"; import "@weiui/css";` once (AI components also `@weiui/css/ai.css`).',
  );
  out.push("- Heavy and AI components use subpaths:");
  const bySubpath = new Map<string, string[]>();
  for (const [name, subpath] of Object.entries(IMPORT_SUBPATHS))
    bySubpath.set(subpath, [...(bySubpath.get(subpath) ?? []), name]);
  for (const [subpath, names] of bySubpath)
    out.push(`  - \`import { ${names.join(", ")} } from "${subpath}"\``);
  out.push(
    "- Style with `wui-*` class names or component variants. Never emit Tailwind utilities in consumer code.",
  );
  out.push("");
  out.push(`## Components (${components.length} pages)`);
  out.push("");
  for (const page of components) out.push(line(page));
  out.push("");
  out.push("## Foundations");
  out.push("");
  for (const page of foundations) out.push(line(page));
  out.push("");
  out.push("## Guides");
  out.push("");
  for (const page of otherGuides) out.push(line(page));
  out.push("");
  out.push("## Machine-readable");
  out.push("");
  out.push(
    `- [llms-full.txt](${siteUrl}/llms-full.txt) — every page above inlined, each component with its specification`,
  );
  out.push(
    `- [registry index](${siteUrl}/registry/index.json) — one JSON record per component: \`${siteUrl}/registry/<Name>.json\``,
  );
  for (const endpoint of STATIC_ENDPOINTS)
    out.push(`- [${endpoint.url.slice(1)}](${siteUrl}${endpoint.url}) — ${endpoint.about}`);
  const tools = mcpTools.length > 0 ? ` (tools: ${mcpTools.join(", ")})` : "";
  out.push(
    `- MCP server: \`npx -y @weiui/mcp\`${tools}; the same server remotely, no sign-in: ${siteUrl}${AGENT_PATHS.mcp} (Streamable HTTP, described by ${siteUrl}${AGENT_PATHS.serverCard})`,
    `- Every documentation page as Markdown: append \`.md\` to its URL (${siteUrl}/docs/installation.md) or request it with \`Accept: text/markdown\``,
    `- [API catalog](${siteUrl}${AGENT_PATHS.apiCatalog}) — every machine-readable entry point above (RFC 9727); [agent skills](${siteUrl}${AGENT_PATHS.skillsIndex})`,
  );
  out.push("");
  out.push(...otherLanguages(pages, siteUrl));
  out.push(...offlineDocsSection());
  return out.join("\n");
}

/**
 * The specification facts of each component the page documents, in one fixed layout, ahead of
 * the page text: status line, import line, parts tree, options.
 */
export function specBlocks(page: DocPage): string[] {
  const records = new Map(buildRegistryRecords().map((record) => [record.name, record]));
  const out: string[] = [];
  for (const name of page.covers) {
    const facts = componentFacts(name, records.get(name));
    if (!facts) continue;
    out.push(
      `### ${name} — specification`,
      "",
      "```text",
      renderSpec(facts, records.get(name)?.compound),
      "```",
      "",
    );
  }
  return out;
}

function renderFull(pages: DocPage[], siteUrl: string): string {
  const out: string[] = [];
  out.push("# WeiUI — Full Documentation");
  out.push("");
  out.push(...releaseSummary(siteUrl));
  out.push(`> Source: ${siteUrl}/llms-full.txt`);
  out.push("");
  out.push(
    "This file inlines every WeiUI documentation page (components + foundations) as plain markdown, with MDX JSX stripped. Use it as deep context when `llms.txt` is not enough.",
  );
  out.push("");
  out.push("---");
  out.push("");

  const ordered = [
    ...pages.filter((p) => p.kind === "foundation"),
    ...pages.filter((p) => p.kind === "guide"),
    ...pages.filter((p) => p.kind === "component"),
  ];

  for (const page of ordered) {
    out.push(`## ${page.title}`);
    out.push("");
    out.push(`Source: ${siteUrl}${page.href}`);
    out.push("");
    out.push(...specBlocks(page));
    // Body already starts with its own `# Title`; strip that to avoid
    // duplicating the heading we just emitted.
    const body = page.body.replace(/^#\s+[^\n]*\n+/, "");
    out.push(body);
    out.push("");
    out.push("---");
    out.push("");
  }

  return out.join("\n");
}

export function buildLlmsTxt(opts: BuildLlmsTxtOptions): void {
  const { outDir, siteUrl } = opts;
  mkdirSync(outDir, { recursive: true });
  const pages = readDocs();
  writeFileSync(
    join(outDir, "facts.json"),
    `${JSON.stringify(publicFacts(siteUrl, opts.mcpTools ?? []))}\n`,
  );
  // Written with the internal unit names like the pages; published with the public ones.
  writeFileSync(
    join(outDir, "llms.txt"),
    publicText(renderSmall(pages, siteUrl, opts.mcpTools ?? [])),
    "utf-8",
  );
  writeFileSync(join(outDir, "llms-full.txt"), publicText(renderFull(pages, siteUrl)), "utf-8");
  for (const locale of PREFIXED_LOCALES) {
    mkdirSync(join(outDir, locale), { recursive: true });
    writeFileSync(
      join(outDir, locale, "llms.txt"),
      publicText(renderLocalizedIndex(locale, readLocalizedDocs(locale, pages), siteUrl)),
      "utf-8",
    );
  }
}

// CLI entry point — invoked by the docs build pipeline.
const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("scripts/build-llms-txt.ts");

if (isMain) {
  const siteUrl = process.env.SITE_URL ?? "https://ui.wei-dev.com";
  const outDir = join(process.cwd(), "public");
  const { tools } = await describeServer();
  buildLlmsTxt({ outDir, siteUrl, mcpTools: tools.map((tool) => tool.name) });
  console.log(`Wrote llms.txt + llms-full.txt to ${outDir}`);
}
