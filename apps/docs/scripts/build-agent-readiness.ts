import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { mcpCommand, mcpPackageName, publicText } from "@weiui/core/distribution";
import ts from "typescript";
import {
  aiReference,
  componentsReference,
  rulesReference,
  skillBody,
  skillDescription,
  verifyReference,
} from "../../../packages/cli/src/agent-kit/content";
import { FRAMEWORKS } from "../../../packages/cli/src/framework";
import { buildDocs, type DocsFiles } from "../../../packages/mcp/src/docs-build";
import { describeServer, type ServerDescription } from "../../../packages/mcp/src/http";
import type { DiscoveryDocument } from "../src/lib/agent-readiness";
import type { PageTool } from "../src/lib/webmcp";
import { type DocPage, readDocs, readLocalizedDocs, specBlocks } from "./build-llms-txt";
import { STATIC_ENDPOINTS } from "./build-static-endpoints";

// `src` is CommonJS under tsx and this folder an ES-module scope: take the exports from either shape.
const agentReadiness = await import("../src/lib/agent-readiness");
const { AGENT_PATHS, hasMarkdownTwin, MEDIA_TYPES, markdownPathOf, searchAdvert } =
  (agentReadiness as { default?: typeof agentReadiness }).default ?? agentReadiness;

/**
 * Builds what the site serves to agents beyond its pages and llms.txt, from the repository's own
 * facts: the Markdown twin of every documentation page (from its MDX), the MCP Server Card and
 * the in-page tool list (from the live MCP server's `tools/list`), the API catalog (from the
 * endpoints the build writes), the agent skills (from the CLI's agent kit) and the statement that
 * nothing needs a sign-in. Runs in the docs build after the registry and the static endpoints;
 * the specification each piece follows is in `docs/design/agent-readiness.md`.
 *
 * Writes into `public/` (served as files) and `src/generated/agent-readiness.json` (the discovery
 * documents the route handlers under `src/app/.well-known` and `src/app/mcp` answer with).
 */

export interface AgentFacts {
  siteUrl: string;
  /** Every documentation page, from its MDX. */
  pages: readonly DocPage[];
  /** The site's llms.txt: the home page's Markdown. */
  llmsTxt: string;
  /**
   * Each other language, by its URL prefix (`zh`): its llms.txt (its home page's Markdown) and
   * every documentation page as its addresses serve it, translated or not.
   */
  languages?: Readonly<
    Record<string, { lang: string; llmsTxt: string; pages: readonly DocPage[] }>
  >;
  /** The live MCP server's declaration. */
  server: ServerDescription;
  /** `packages/mcp/package.json`: description and repository. */
  mcpPackage: { description: string; repository: { url: string; directory?: string } };
  /** The offline docs bundle of the MCP server and the CLI. */
  docs: DocsFiles;
  /** The registry's component names, canonical case. */
  componentNames: readonly string[];
  /** The playground's URL for a component, with `{name}` where the name goes. */
  playgroundTemplate: string;
}

const yaml = (value: string) => JSON.stringify(value);

/** The front matter's `agent:` block: where to search the site (Cloudflare's Search for Agents). */
const agentBlock = (siteUrl: string, lang?: string) => [
  "agent:",
  ...Object.entries(searchAdvert(siteUrl, lang?.startsWith("zh") ? "zh" : "en")).map(
    ([key, value]) => `  ${key}: ${yaml(value)}`,
  ),
];
const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest("hex");

/** The Markdown of a documentation page: front matter, the component specifications, the page text. */
export function markdownTwin(page: DocPage, siteUrl: string): string {
  const body = page.body.replace(/^#\s+[^\n]*\n+/, "");
  return publicText(
    [
      "---",
      `title: ${yaml(page.title)}`,
      ...(page.description ? [`description: ${yaml(page.description)}`] : []),
      `url: ${siteUrl}${page.href}`,
      ...(page.lang ? [`lang: ${page.lang}`] : []),
      ...(page.untranslatedFrom
        ? ["translated: false", `canonical: ${siteUrl}${page.untranslatedFrom}`]
        : []),
      ...agentBlock(siteUrl, page.lang),
      "---",
      "",
      `# ${page.title}`,
      "",
      ...specBlocks(page),
      body,
      "",
    ].join("\n"),
  );
}

/** The home page's Markdown: llms.txt, which is the site's overview in Markdown, with front matter. */
export function homeMarkdown(llmsTxt: string, siteUrl: string, prefix = "", lang?: string): string {
  return [
    "---",
    'title: "WeiUI"',
    `url: ${siteUrl}${prefix === "" ? "/" : prefix}`,
    ...(lang === undefined ? [] : [`lang: ${lang}`]),
    ...agentBlock(siteUrl, lang),
    "---",
    "",
    llmsTxt.trimEnd(),
    "",
  ].join("\n");
}

/** Every Markdown twin, by the path it is served at. */
export function markdownFiles(facts: AgentFacts): Map<string, string> {
  const files = new Map<string, string>([
    [markdownPathOf("/"), homeMarkdown(facts.llmsTxt, facts.siteUrl)],
  ]);
  for (const page of facts.pages) {
    if (!hasMarkdownTwin(page.href)) throw new Error(`${page.href}: a docs page outside /docs`);
    files.set(markdownPathOf(page.href), markdownTwin(page, facts.siteUrl));
  }
  for (const [locale, language] of Object.entries(facts.languages ?? {})) {
    const prefix = `/${locale}`;
    files.set(
      markdownPathOf(prefix),
      homeMarkdown(language.llmsTxt, facts.siteUrl, prefix, language.lang),
    );
    for (const page of language.pages) {
      if (!hasMarkdownTwin(page.href)) throw new Error(`${page.href}: a docs page outside /docs`);
      files.set(markdownPathOf(page.href), markdownTwin(page, facts.siteUrl));
    }
  }
  return files;
}

interface Link {
  href: string;
  type?: string;
  title?: string;
}

/** The machine-readable entry points, in the order the API catalog lists them. */
export function entryPoints(facts: AgentFacts): Link[] {
  const site = facts.siteUrl;
  const typeOf = (url: string) =>
    url.endsWith(".css")
      ? "text/css"
      : url === "/schema.json"
        ? "application/schema+json"
        : "application/json";
  return [
    {
      href: `${site}${AGENT_PATHS.mcp}`,
      title: `MCP server (Streamable HTTP, no sign-in): the tools of ${mcpPackageName}`,
    },
    {
      href: `${site}${AGENT_PATHS.serverCard}`,
      type: MEDIA_TYPES.serverCard,
      title: "MCP Server Card",
    },
    {
      href: `${site}/registry/index.json`,
      type: "application/json",
      title: "Component registry: one record per component at /registry/<Name>.json",
    },
    ...STATIC_ENDPOINTS.map((endpoint) => ({
      href: `${site}${endpoint.url}`,
      type: typeOf(endpoint.url),
      title: endpoint.about,
    })),
    {
      href: `${site}/search-index.json`,
      type: "application/json",
      title: "Search index: every page's title, URL and text",
    },
    {
      href: `${site}${AGENT_PATHS.offlineDocs}`,
      type: "application/json",
      title: "Offline docs bundle: the Markdown the MCP server's resources and the CLI serve",
    },
    {
      href: `${site}${AGENT_PATHS.facts}`,
      type: "application/json",
      title: "WeiUI releases and runtime matrix",
    },
    {
      href: `${site}${AGENT_PATHS.docsSearch}?q={query}`,
      type: "text/markdown",
      title: "Search only WeiUI docs",
    },
    { href: `${site}/llms.txt`, type: "text/plain", title: "llms.txt" },
    { href: `${site}/llms-full.txt`, type: "text/plain", title: "llms-full.txt" },
    { href: `${site}/sitemap.xml`, type: "application/xml", title: "Sitemap" },
    {
      href: `${site}${AGENT_PATHS.skillsIndex}`,
      type: "application/json",
      title: "Agent skills",
    },
    { href: `${site}${AGENT_PATHS.aiCatalog}`, type: "application/json", title: "AI Catalog" },
    {
      href: `${site}${AGENT_PATHS.poppy}`,
      type: "application/json",
      title: "Personal Agent Protocol discovery",
    },
    {
      href: `${site}${AGENT_PATHS.search}?q={query}`,
      type: "text/markdown",
      title: "Site search: the best matching pages as Markdown",
    },
    { href: `${site}${AGENT_PATHS.authMd}`, type: "text/markdown", title: "auth.md" },
    { href: `${site}${markdownPathOf("/")}`, type: "text/markdown", title: "WeiUI (Markdown)" },
    ...facts.pages.map((page) => ({
      href: `${site}${markdownPathOf(page.href)}`,
      type: "text/markdown",
      title: `${page.title} (Markdown)`,
    })),
    // Each other language: its llms.txt, its home page and the pages it has translated.
    ...Object.entries(facts.languages ?? {}).flatMap(([locale, language]) => [
      { href: `${site}/${locale}/llms.txt`, type: "text/plain", title: `llms.txt (${locale})` },
      {
        href: `${site}${markdownPathOf(`/${locale}`)}`,
        type: "text/markdown",
        title: `WeiUI (Markdown, ${locale})`,
      },
      ...language.pages
        .filter((page) => page.untranslatedFrom === undefined)
        .map((page) => ({
          href: `${site}${markdownPathOf(page.href)}`,
          type: "text/markdown",
          title: `${page.title} (Markdown, ${locale})`,
        })),
    ]),
  ];
}

/**
 * The API catalog (RFC 9727, Linkset JSON per RFC 9264): the catalog's own entry lists every
 * entry point as an `item` (Appendix A.1); the two APIs with a description of their own, the MCP
 * endpoint and the registry, each get an entry with `service-desc` and `service-doc`
 * (Appendix A.2).
 */
export function apiCatalog(facts: AgentFacts): Record<string, unknown> {
  const site = facts.siteUrl;
  const guide = [
    { href: `${site}/docs/ai-guide`, type: "text/html" },
    { href: `${site}${markdownPathOf("/docs/ai-guide")}`, type: "text/markdown" },
  ];
  return {
    linkset: [
      { anchor: `${site}${AGENT_PATHS.apiCatalog}`, item: entryPoints(facts) },
      {
        anchor: `${site}${AGENT_PATHS.mcp}`,
        "service-desc": [
          { href: `${site}${AGENT_PATHS.serverCard}`, type: MEDIA_TYPES.serverCard },
        ],
        "service-doc": guide,
      },
      {
        anchor: `${site}/registry/`,
        "service-desc": [{ href: `${site}/schema.json`, type: "application/schema+json" }],
        "service-doc": guide,
      },
    ],
  };
}

/** `https://ui.wei-dev.com` → `com.wei-dev.ui`: the reverse-DNS namespace of the site. */
export function reverseDns(siteUrl: string): string {
  return new URL(siteUrl).hostname.split(".").reverse().join(".");
}

/**
 * The MCP Server Card. The fields of the final format (SEP-2127, schema.ts of
 * https://github.com/modelcontextprotocol/experimental-ext-server-card: `$schema`, `name`,
 * `version`, `description`, `remotes`, …), and, beside them, the three fields of the earlier
 * SEP-1649 draft that Cloudflare's agent-readiness check reads (`serverInfo`, `transport`,
 * `capabilities`): the schema allows extra members, so one document satisfies both. The card
 * names no tools: SEP-2127 leaves them to `tools/list`.
 */
export function serverCard(facts: AgentFacts): Record<string, unknown> {
  const { server, siteUrl, mcpPackage } = facts;
  const endpoint = `${siteUrl}${AGENT_PATHS.mcp}`;
  const repository = new URL(mcpPackage.repository.url.replace(/^git\+/, "").replace(/\.git$/, ""));
  const namespace = reverseDns(siteUrl);
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: `${namespace}/mcp`,
    version: server.version,
    title: "WeiUI",
    description: mcpPackage.description,
    websiteUrl: `${siteUrl}/docs/ai-guide`,
    repository: {
      url: repository.href,
      source: repository.hostname.replace(/\.com$/, ""),
      ...(mcpPackage.repository.directory ? { subfolder: mcpPackage.repository.directory } : {}),
    },
    remotes: [
      {
        type: "streamable-http",
        url: endpoint,
        supportedProtocolVersions: [...server.protocolVersions],
      },
    ],
    _meta: {
      [`${namespace}/package`]: { npm: mcpPackageName, command: mcpCommand, transport: "stdio" },
    },
    serverInfo: { name: server.name, version: server.version },
    transport: { type: "streamable-http", endpoint },
    capabilities: server.capabilities,
  };
}

const SKILL_RUNTIMES = FRAMEWORKS;
const skillName = (runtime: string) => `weiui-${runtime}`;

/** The files of WeiUI's skill for a runtime: the CLI agent kit's skill folder, by path. */
export function skillFiles(
  runtime: (typeof FRAMEWORKS)[number],
  docs: DocsFiles,
): Map<string, string> {
  const head = `---\nname: ${skillName(runtime)}\ndescription: ${yaml(skillDescription(runtime))}\n---\n\n`;
  return new Map([
    ["SKILL.md", `${head}${skillBody(runtime)}\n`],
    ["references/rules.md", `${rulesReference()}\n`],
    [
      "references/components.md",
      `${componentsReference(docs.get("index.md") ?? "# Components\n")}`,
    ],
    ["references/verify.md", `${verifyReference(runtime)}\n`],
    ["references/ai-components.md", `${aiReference()}\n`],
  ]);
}

/**
 * A ustar archive of the files (POSIX.1-1988), gzipped: the format the skills discovery RFC
 * names first for a skill with supporting files. Fixed owner, mode and time, so the same files
 * give the same bytes and the same digest.
 */
export function tarGz(files: ReadonlyMap<string, string>): Uint8Array {
  const blocks: Buffer[] = [];
  for (const [path, text] of files) {
    if (path.length > 100 || path.includes("..") || path.startsWith("/"))
      throw new Error(`${path}: not a safe archive path`);
    const data = Buffer.from(text, "utf8");
    const header = Buffer.alloc(512);
    const field = (value: string, offset: number, length: number) =>
      header.write(value, offset, length, "ascii");
    const octal = (value: number, length: number) =>
      `${value.toString(8).padStart(length - 1, "0")}\0`;
    header.write(path, 0, 100, "utf8");
    field(octal(0o644, 8), 100, 8);
    field(octal(0, 8), 108, 8);
    field(octal(0, 8), 116, 8);
    field(octal(data.length, 12), 124, 12);
    field(octal(0, 12), 136, 12);
    field("        ", 148, 8);
    field("0", 156, 1);
    field("ustar\0", 257, 6);
    field("00", 263, 2);
    const checksum = header.reduce((sum, byte) => sum + byte, 0);
    field(`${checksum.toString(8).padStart(6, "0")}\0 `, 148, 8);
    blocks.push(header, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks), { level: 9 });
}

export interface SkillArchive {
  name: string;
  description: string;
  /** The path the archive is served at. */
  path: string;
  bytes: Uint8Array;
}

export function skillArchives(docs: DocsFiles): SkillArchive[] {
  return SKILL_RUNTIMES.map((runtime) => ({
    name: skillName(runtime),
    description: skillDescription(runtime),
    path: `${AGENT_PATHS.skillsDir}/${skillName(runtime)}.tar.gz`,
    bytes: tarGz(skillFiles(runtime, docs)),
  }));
}

/** The Agent Skills discovery index, v0.2.0. */
export function skillsIndex(archives: readonly SkillArchive[]): Record<string, unknown> {
  return {
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: archives.map((archive) => ({
      name: archive.name,
      type: "archive",
      description: archive.description,
      url: archive.path,
      digest: `sha256:${sha256(archive.bytes)}`,
    })),
  };
}

/**
 * The AI Catalog (https://github.com/Agent-Card/ai-catalog), the discovery document SEP-2127
 * names for Server Cards: the MCP server and the API catalog, each by URL.
 */
export function aiCatalog(facts: AgentFacts): Record<string, unknown> {
  const host = new URL(facts.siteUrl).hostname;
  return {
    specVersion: "1.0",
    host: { displayName: "WeiUI", identifier: `did:web:${host}` },
    entries: [
      {
        identifier: `urn:air:${host}:mcp:weiui`,
        displayName: "WeiUI MCP server",
        type: MEDIA_TYPES.serverCard,
        url: `${facts.siteUrl}${AGENT_PATHS.serverCard}`,
        representativeQueries: facts.server.tools
          .slice(0, 5)
          .map((tool) => (tool.title ?? tool.name).toLowerCase()),
      },
      {
        identifier: `urn:air:${host}:api:catalog`,
        displayName: "WeiUI API catalog",
        type: "application/linkset+json",
        url: `${facts.siteUrl}${AGENT_PATHS.apiCatalog}`,
        representativeQueries: [
          "component registry json",
          "design tokens",
          "documentation as markdown",
        ],
      },
    ],
  };
}

/**
 * The Personal Agent Protocol's discovery document
 * (https://personalagentprotocol.org/docs/1.0/spec#discovery): who runs the site, and `web` with
 * no members, which tells a personal agent to browse it as a signed-out visitor. No `auth`: there
 * is no sign-in.
 */
export function poppy(facts: AgentFacts): Record<string, unknown> {
  return {
    protocol_version: "1.0",
    organization: { name: "WeiUI", domain: new URL(facts.siteUrl).host },
    web: {},
  };
}

/**
 * `/auth.md`: the site has no sign-in. Auth.md (https://github.com/workos/auth.md) describes how
 * an agent registers with a service; for a service without OAuth metadata the check's guidance is
 * a self-contained file naming the audience, the registration endpoints, the methods and how
 * credentials are used (https://isitagentready.com/.well-known/agent-skills/auth-md/SKILL.md).
 * Here every one of those is "none": anonymous access to everything.
 */
export function authMd(facts: AgentFacts): string {
  return [
    "# WeiUI auth.md",
    "",
    "You are an agent. Nothing on this site needs a sign-in: every page, every file and the MCP endpoint answer anonymous requests. There is no account to create and no credential to obtain.",
    "",
    "## Discovery",
    "",
    "- Protected Resource Metadata: none (`/.well-known/oauth-protected-resource` does not exist).",
    "- Authorization server: none (`/.well-known/oauth-authorization-server` does not exist).",
    "",
    "## Registration",
    "",
    "- Agent audience: any agent, crawler or tool.",
    "- Registration or provisioning endpoint: none.",
    "- Supported methods: anonymous access only.",
    "",
    "## Credentials",
    "",
    "- None are issued and none are accepted: send no `Authorization` header.",
    "- Usage of the content: see the `Content-Signal` line of `/robots.txt` (search, AI input and AI training all allowed).",
    "",
    "## What you can call",
    "",
    ...entryPoints(facts)
      .filter((link) => !link.href.endsWith(".md"))
      .map((link) => `- ${link.href}${link.title ? ` — ${link.title}` : ""}`),
    "",
  ].join("\n");
}

/** The tools the page registers for a browser's agent: these of the MCP server's, and the playground. */
export const PAGE_MCP_TOOLS = [
  "search_components",
  "get_component",
  "get_example",
  "check_usage",
  "describe_design",
  "read_design",
  "edit_design",
  "export_design",
] as const;

export function pageTools(facts: AgentFacts): PageTool[] {
  const fromServer = PAGE_MCP_TOOLS.map((name): PageTool => {
    const tool = facts.server.tools.find((candidate) => candidate.name === name);
    if (tool === undefined) throw new Error(`The MCP server has no ${name} tool`);
    return {
      name: tool.name,
      ...(tool.title ? { title: tool.title } : {}),
      description: tool.description ?? tool.name,
      inputSchema: tool.inputSchema as Record<string, unknown>,
      annotations: { readOnlyHint: false, ...tool.annotations },
      run: { kind: "mcp", endpoint: AGENT_PATHS.mcp },
    };
  });
  return [
    ...fromServer,
    {
      name: "open_playground",
      title: "Open the playground",
      description:
        "Open the WeiUI playground in this tab on one component: the Composer on that component alone, its props set from its specification, rendered by React, Vue, Svelte and Elements, with its code in all four. Call it when the user wants to see or try a component. Find the name first with search_components; a name the playground does not offer opens its default component, and the page says so.",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string", description: "Component name: Button, Dialog, DataTable." },
        },
        required: ["name"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      run: { kind: "navigate", template: facts.playgroundTemplate, names: facts.componentNames },
    },
  ];
}

/** `/webmcp.js`: `src/lib/webmcp.ts` as JavaScript, with the tool list as its `tools` export. */
export function webmcpModule(tools: readonly PageTool[], source: string): string {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
  });
  return `// Built from apps/docs/src/lib/webmcp.ts by scripts/build-agent-readiness.ts.\n${outputText}\nexport const tools = ${JSON.stringify(tools)};\n`;
}

/** A discovery document with its media type and entity tag, as the route handlers serve it. */
export function discoveryDocument(value: unknown, type: string): DiscoveryDocument {
  const body = `${JSON.stringify(value, null, 2)}\n`;
  return { body, type, etag: `"${sha256(body).slice(0, 32)}"` };
}

export interface AgentOutputs {
  /** Files under `public/`, by served path. */
  publicFiles: Map<string, string | Uint8Array>;
  /** `src/generated/agent-readiness.json`. */
  documents: Record<string, DiscoveryDocument>;
}

export function buildAgentOutputs(facts: AgentFacts, webmcpSource: string): AgentOutputs {
  const archives = skillArchives(facts.docs);
  const publicFiles = new Map<string, string | Uint8Array>(markdownFiles(facts));
  publicFiles.set(AGENT_PATHS.authMd, authMd(facts));
  publicFiles.set(AGENT_PATHS.webmcp, webmcpModule(pageTools(facts), webmcpSource));
  publicFiles.set(AGENT_PATHS.offlineDocs, `${JSON.stringify(Object.fromEntries(facts.docs))}\n`);
  for (const archive of archives) publicFiles.set(archive.path, archive.bytes);
  return {
    publicFiles,
    documents: {
      apiCatalog: discoveryDocument(apiCatalog(facts), MEDIA_TYPES.apiCatalog),
      serverCard: discoveryDocument(serverCard(facts), MEDIA_TYPES.serverCard),
      aiCatalog: discoveryDocument(aiCatalog(facts), MEDIA_TYPES.json),
      skillsIndex: discoveryDocument(skillsIndex(archives), MEDIA_TYPES.json),
      poppy: discoveryDocument(poppy(facts), MEDIA_TYPES.json),
    },
  };
}

export function writeAgentOutputs(
  outputs: AgentOutputs,
  publicDir: string,
  generatedFile: string,
): void {
  for (const [path, content] of outputs.publicFiles) {
    const target = join(publicDir, ...path.split("/"));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  mkdirSync(dirname(generatedFile), { recursive: true });
  writeFileSync(generatedFile, `${JSON.stringify(outputs.documents, null, 2)}\n`);
}

// `src` is CommonJS under tsx and this folder an ES-module scope: the export is taken from either shape.
const i18n = await import("../src/i18n/config");

const MCP_PACKAGE_JSON = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "packages",
  "mcp",
  "package.json",
);

/**
 * The facts of this repository, read as the docs build leaves them in `publicDir`: llms.txt and
 * the registry (written by the build steps before this one).
 */
export async function readFacts(publicDir: string, siteUrl: string): Promise<AgentFacts> {
  const registryDir = join(publicDir, "registry");
  const llms = join(publicDir, "llms.txt");
  if (!existsSync(llms)) throw new Error("public/llms.txt is missing: run build-llms-txt first");
  if (!existsSync(join(registryDir, "index.json")))
    throw new Error("public/registry is missing: run build-registry first");
  const index = JSON.parse(readFileSync(join(registryDir, "index.json"), "utf8")) as {
    components: Array<{ name: string }>;
  };
  const mcpPackage = JSON.parse(readFileSync(MCP_PACKAGE_JSON, "utf8")) as AgentFacts["mcpPackage"];
  // The playground's own address, with `{name}` where the name goes.
  // `src` is CommonJS under tsx and this folder an ES-module scope: take the export from either shape.
  const playground = await import("../src/lib/playground");
  const { PLAYGROUND_TEMPLATE } =
    (playground as { default?: typeof playground }).default ?? playground;
  const pages = readDocs();
  const { PREFIXED_LOCALES, LOCALE_INFO } = (i18n as { default?: typeof i18n }).default ?? i18n;
  const languages = Object.fromEntries(
    PREFIXED_LOCALES.map((locale) => {
      const file = join(publicDir, locale, "llms.txt");
      if (!existsSync(file))
        throw new Error(`public/${locale}/llms.txt is missing: run build-llms-txt first`);
      return [
        locale,
        {
          lang: LOCALE_INFO[locale].lang,
          llmsTxt: readFileSync(file, "utf8"),
          pages: readLocalizedDocs(locale, pages),
        },
      ];
    }),
  );
  return {
    siteUrl,
    pages,
    languages,
    llmsTxt: readFileSync(llms, "utf8"),
    server: await describeServer({ registryDir }),
    mcpPackage,
    docs: buildDocs({ registryDir }),
    componentNames: index.components.map((component) => component.name),
    playgroundTemplate: PLAYGROUND_TEMPLATE,
  };
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/build-agent-readiness.ts");
if (isMain) {
  const root = process.cwd();
  const siteUrl = process.env.SITE_URL ?? "https://ui.wei-dev.com";
  const facts = await readFacts(join(root, "public"), siteUrl);
  const source = readFileSync(join(root, "src", "lib", "webmcp.ts"), "utf8");
  const outputs = buildAgentOutputs(facts, source);
  // Hash the published text, independent of the OS, build time and Next's asset IDs.
  const pages: Record<string, string> = {};
  // Static Assets handles direct Markdown URLs ahead of Next. Cloudflare
  // accepts at most 100 header rules, so share one splat per docs subtree.
  const canonicalRoutes = new Map<string, string>();
  for (const [path, body] of outputs.publicFiles) {
    if (!path.endsWith(".md") || typeof body !== "string") continue;
    const route = path.replace(/\/index\.md$/, "").replace(/\.md$/, "") || "/";
    if (!hasMarkdownTwin(route) || markdownPathOf(route) !== path) continue;
    pages[route] = createHash("sha256").update(body.replace(/\r\n/g, "\n")).digest("hex");
    const prefix = route.match(/^\/(?:zh\/)?docs\//)?.[0];
    if (prefix) canonicalRoutes.set(`${prefix}*.md`, `${prefix}:splat`);
    else canonicalRoutes.set(path, route);
  }
  const headers = [
    // Next puts a content hash or the build's ID in these URLs, so a copy never goes stale.
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    ...Array.from(canonicalRoutes).flatMap(([path, route]) => [
      path,
      `  Link: <${siteUrl}${route}>; rel="canonical"`,
      "  Content-Type: text/markdown; charset=utf-8",
    ]),
  ];
  writeFileSync(join(root, "public", "_headers"), `${headers.join("\n")}\n`);
  writeFileSync(
    join(root, "public", "search-manifest.json"),
    `${JSON.stringify({ siteUrl, pages })}\n`,
  );
  writeAgentOutputs(
    outputs,
    join(root, "public"),
    join(root, "src", "generated", "agent-readiness.json"),
  );
  console.log(
    `Agent readiness: ${outputs.publicFiles.size} files in public/, ${Object.keys(outputs.documents).length} discovery documents.`,
  );
}
