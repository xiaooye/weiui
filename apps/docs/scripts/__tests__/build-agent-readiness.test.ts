import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { publicText } from "@weiui/core/distribution";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listRoutes } from "../../src/lib/routes";
import {
  type AgentFacts,
  type AgentOutputs,
  apiCatalog,
  buildAgentOutputs,
  entryPoints,
  markdownTwin,
  PAGE_MCP_TOOLS,
  readFacts,
  reverseDns,
  serverCard,
  tarGz,
} from "../build-agent-readiness";
import { buildLlmsTxt } from "../build-llms-txt";
import { buildRegistry } from "../build-registry";

const SITE = "https://ui.wei-dev.com";

/** The files of a ustar archive: what an agent's tar would extract. */
function untar(archive: Uint8Array): Map<string, string> {
  const data = Buffer.from(archive);
  const files = new Map<string, string>();
  for (let offset = 0; offset + 512 <= data.length; ) {
    const header = data.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const name = header.subarray(0, 100).toString("utf8").replace(/\0.*$/s, "");
    const size = Number.parseInt(header.subarray(124, 136).toString("ascii"), 8);
    const sum = header.reduce(
      (total, byte, index) => total + (index >= 148 && index < 156 ? 32 : byte),
      0,
    );
    expect(Number.parseInt(header.subarray(148, 156).toString("ascii"), 8)).toBe(sum);
    files.set(name, data.subarray(offset + 512, offset + 512 + size).toString("utf8"));
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

let dir: string;
let facts: AgentFacts;
let outputs: AgentOutputs;
const text = (path: string) => {
  const value = outputs.publicFiles.get(path);
  if (typeof value !== "string") throw new Error(`${path} is not a text file`);
  return value;
};
const json = (name: keyof AgentOutputs["documents"]) =>
  JSON.parse(outputs.documents[name]?.body ?? "null") as Record<string, unknown>;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "wui-agents-"));
  buildRegistry({ outDir: join(dir, "registry") });
  buildLlmsTxt({ outDir: dir, siteUrl: SITE });
  facts = await readFacts(dir, SITE);
  outputs = buildAgentOutputs(
    facts,
    readFileSync(join(import.meta.dirname, "..", "..", "src", "lib", "webmcp.ts"), "utf8"),
  );
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("Markdown twins", () => {
  it("writes one per documentation page, at the page's URL with .md, and the home page as /index.md", () => {
    const docsRoutes = listRoutes(join(import.meta.dirname, "..", "..", "src", "app")).filter(
      (route) => route === "/docs" || route.startsWith("/docs/"),
    );
    for (const route of docsRoutes)
      expect(outputs.publicFiles.has(`${route}.md`), route).toBe(true);
    expect(text("/index.md")).toContain(facts.llmsTxt.trim());
  });

  it("writes every page again under each other language, naming the language of its text", () => {
    const english = [...outputs.publicFiles.keys()].filter((path) =>
      /^\/docs(\/|\.md$)/.test(path),
    );
    for (const path of english) expect(outputs.publicFiles.has(`/zh${path}`), path).toBe(true);
    expect(text("/zh/index.md")).toMatch(
      /^---\ntitle: "WeiUI"\nurl: https:\/\/ui\.wei-dev\.com\/zh\nlang: zh-CN\nagent:\n/,
    );
    // A translated page: its own text and address, and links that stay in the language.
    const button = text("/zh/docs/components/button.md");
    expect(button).toMatch(
      /\nurl: https:\/\/ui\.wei-dev\.com\/zh\/docs\/components\/button\nlang: zh-CN\n/,
    );
    expect(button).not.toContain("translated: false");
    expect(button).not.toMatch(/\]\(\/docs[/)#]/);
    const hrefs = entryPoints(facts).map((entry) => entry.href);
    expect(hrefs).toContain("https://ui.wei-dev.com/zh/llms.txt");
    expect(hrefs).toContain("https://ui.wei-dev.com/zh/docs/components/button.md");
  });

  it("says so on a page that has no translation yet, and keeps it out of the catalog", () => {
    // Every page is translated today, so the case is made here: the same facts with one Chinese
    // page given back its English text, as `build-llms-txt` describes a page with no translation.
    const zh = facts.languages?.zh;
    const english = facts.pages.find((page) => page.href === "/docs/tokens");
    if (!zh || !english) throw new Error("the facts have no Chinese pages or no /docs/tokens");
    const lacking: AgentFacts = {
      ...facts,
      languages: {
        ...facts.languages,
        zh: {
          ...zh,
          pages: zh.pages.map((page) =>
            page.href === "/zh/docs/tokens"
              ? { ...english, href: page.href, lang: "en", untranslatedFrom: english.href }
              : page,
          ),
        },
      },
    };
    const twin = buildAgentOutputs(
      lacking,
      readFileSync(join(import.meta.dirname, "..", "..", "src", "lib", "webmcp.ts"), "utf8"),
    ).publicFiles.get("/zh/docs/tokens.md");
    expect(twin).toContain("\nlang: en\ntranslated: false\n");
    expect(twin).toContain("\ncanonical: https://ui.wei-dev.com/docs/tokens\n");
    // The catalog lists a language's translated pages only: the others are the English entries.
    const hrefs = entryPoints(lacking).map((entry) => entry.href);
    expect(hrefs).toContain("https://ui.wei-dev.com/zh/docs/components/button.md");
    expect(hrefs).not.toContain("https://ui.wei-dev.com/zh/docs/tokens.md");
  });

  it("gives each front matter, a title, the specification and no MDX", () => {
    const button = text("/docs/components/button.md");
    expect(button).toMatch(
      /^---\ntitle: "Button"\ndescription: ".+"\nurl: https:\/\/ui\.wei-dev\.com\/docs\/components\/button\nagent:\n( {2}\w+: ".+"\n){4}---\n\n# Button\n/,
    );
    // The site search, where Cloudflare's Search for Agents puts it.
    expect(button).toContain('  endpoint: "https://ui.wei-dev.com/.well-known/search?q={query}"\n');
    expect(text("/index.md")).toMatch(
      /^---\ntitle: "WeiUI"\nurl: https:\/\/ui\.wei-dev\.com\/\nagent:\n/,
    );
    expect(button).toContain("### Button — specification");
    const prose = button.replace(/^```[^\n]*\n[\s\S]*?^```$/gm, "");
    expect(prose).not.toMatch(/^import\s/m);
    expect(prose).not.toMatch(/<Preview\b|<ComponentPreview\b/);
  });

  it("keeps fenced code as the page wrote it and uses the public package names", () => {
    const page = facts.pages.find((candidate) => candidate.href === "/docs/cli");
    if (!page) throw new Error("no CLI page");
    const fences = page.body.match(/^```[^\n]*\n[\s\S]*?^```$/gm) ?? [];
    expect(fences.length).toBeGreaterThan(0);
    const twin = markdownTwin(page, SITE);
    for (const fence of fences) expect(twin).toContain(publicText(fence));
    expect(twin).not.toMatch(/@weiui\/(react|vue|svelte|elements|css|tokens)\b/);
  });

  it("links the docs root as /docs, not its source file", () => {
    expect(facts.pages.map((page) => page.href)).toContain("/docs");
    for (const page of facts.pages) expect(page.href).not.toMatch(/\.mdx$/);
  });
});

describe("API catalog", () => {
  it("is a linkset whose catalog entry lists every entry point, and the APIs with a description and docs", () => {
    const catalog = apiCatalog(facts) as { linkset: Array<Record<string, unknown>> };
    const [self, mcp, registry] = catalog.linkset;
    expect(self?.anchor).toBe(`${SITE}/.well-known/api-catalog`);
    const items = ((self?.item ?? []) as Array<{ href: string }>).map((link) => link.href);
    for (const path of [
      "/mcp",
      "/registry/index.json",
      "/schema.json",
      "/tokens.json",
      "/search-index.json",
      "/llms.txt",
      "/docs/components/button.md",
    ])
      expect(items).toContain(`${SITE}${path}`);
    expect(mcp?.anchor).toBe(`${SITE}/mcp`);
    expect(mcp?.["service-desc"]).toEqual([
      { href: `${SITE}/mcp/server-card`, type: "application/mcp-server-card+json" },
    ]);
    expect(registry?.["service-desc"]).toEqual([
      { href: `${SITE}/schema.json`, type: "application/schema+json" },
    ]);
    for (const entry of [mcp, registry]) expect(entry?.["service-doc"]).toBeDefined();
    expect(outputs.documents.apiCatalog?.type).toBe(
      'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
    );
  });

  it("lists each entry point once", () => {
    const hrefs = entryPoints(facts).map((link) => link.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});

describe("MCP Server Card", () => {
  it("has the fields SEP-2127 requires, from the live server and the package", () => {
    const card = serverCard(facts);
    expect(card).toMatchObject({
      $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
      name: "com.wei-dev.ui/mcp",
      version: facts.server.version,
      description: facts.mcpPackage.description,
      remotes: [{ type: "streamable-http", url: `${SITE}/mcp` }],
      repository: {
        url: "https://github.com/xiaooye/weiui",
        source: "github",
        subfolder: "packages/mcp",
      },
    });
    expect((card.description as string).length).toBeLessThanOrEqual(100);
    const [remote] = card.remotes as Array<{ supportedProtocolVersions: string[] }>;
    expect(remote?.supportedProtocolVersions).toEqual([...facts.server.protocolVersions]);
    expect(card).not.toHaveProperty("tools");
  });

  it("carries the fields Cloudflare's check reads beside them", () => {
    expect(serverCard(facts)).toMatchObject({
      serverInfo: { name: facts.server.name, version: facts.server.version },
      transport: { type: "streamable-http", endpoint: `${SITE}/mcp` },
      capabilities: facts.server.capabilities,
    });
  });

  it("names the site in reverse DNS", () => {
    expect(reverseDns("https://ui.wei-dev.com")).toBe("com.wei-dev.ui");
  });
});

describe("agent skills", () => {
  it("indexes one archive per runtime with the digest of its bytes", () => {
    const index = json("skillsIndex") as { $schema: string; skills: Array<Record<string, string>> };
    expect(index.$schema).toBe("https://schemas.agentskills.io/discovery/0.2.0/schema.json");
    expect(index.skills.map((skill) => skill.name)).toEqual([
      "weiui-react",
      "weiui-vue",
      "weiui-svelte",
      "weiui-elements",
    ]);
    for (const skill of index.skills) {
      const bytes = outputs.publicFiles.get(skill.url ?? "");
      if (!(bytes instanceof Uint8Array)) throw new Error(`${skill.url} was not written`);
      expect(skill.type).toBe("archive");
      expect(skill.digest).toBe(`sha256:${createHash("sha256").update(bytes).digest("hex")}`);
      const files = untar(gunzipSync(bytes));
      const skillMd = files.get("SKILL.md") ?? "";
      expect(skillMd).toMatch(new RegExp(`^---\\nname: ${skill.name}\\ndescription: `));
      const description = /^description: (.+)$/m.exec(skillMd)?.[1] ?? "null";
      expect(JSON.parse(description)).toBe(skill.description);
      for (const match of skillMd.matchAll(/`(references\/[^`]+)`/g))
        expect(files.has(match[1] ?? "")).toBe(true);
    }
  });

  it("archives the same files to the same bytes", () => {
    const files = new Map([
      ["SKILL.md", "---\nname: a\ndescription: b\n---\n"],
      ["references/x.md", "x".repeat(700)],
    ]);
    const archive = tarGz(files);
    expect(Buffer.from(archive).equals(Buffer.from(tarGz(files)))).toBe(true);
    expect(untar(gunzipSync(archive))).toEqual(files);
    expect(() => tarGz(new Map([["../escape", ""]]))).toThrow(/safe/);
  });
});

describe("AI Catalog and auth.md", () => {
  it("points the AI Catalog at the server card and the API catalog", () => {
    const catalog = json("aiCatalog") as {
      host: { identifier: string };
      entries: Array<{ url: string; identifier: string }>;
    };
    expect(catalog.host.identifier).toBe("did:web:ui.wei-dev.com");
    expect(catalog.entries.map((entry) => entry.url)).toEqual([
      `${SITE}/mcp/server-card`,
      `${SITE}/.well-known/api-catalog`,
    ]);
    for (const entry of catalog.entries)
      expect(entry.identifier).toMatch(/^urn:air:[^:]+:[^:]+:[^:]+$/);
  });

  it("publishes the Personal Agent Protocol document: the site's host, browsing without sign-in", () => {
    expect(json("poppy")).toEqual({
      protocol_version: "1.0",
      organization: { name: "WeiUI", domain: "ui.wei-dev.com" },
      web: {},
    });
  });

  it("says in auth.md that nothing needs a sign-in, and lists what can be called", () => {
    const auth = text("/auth.md");
    expect(auth).toMatch(/^# WeiUI auth\.md\n/);
    expect(auth).toContain("Nothing on this site needs a sign-in");
    expect(auth).toContain(`- ${SITE}/mcp `);
    expect(auth).not.toMatch(/\.md —/);
  });
});

describe("WebMCP", () => {
  it("offers three of the MCP server's tools, with its schemas, and the playground", async () => {
    const file = join(dir, "webmcp.mjs");
    const { writeFileSync } = await import("node:fs");
    writeFileSync(file, text("/webmcp.js"));
    const module = (await import(/* @vite-ignore */ `file://${file.replace(/\\/g, "/")}`)) as {
      tools: Array<{
        name: string;
        inputSchema: unknown;
        run: { kind: string; template?: string; names?: string[] };
      }>;
      start: unknown;
    };
    expect(typeof module.start).toBe("function");
    expect(module.tools.map((tool) => tool.name)).toEqual([...PAGE_MCP_TOOLS, "open_playground"]);
    for (const name of PAGE_MCP_TOOLS) {
      const declared = facts.server.tools.find((tool) => tool.name === name);
      expect(module.tools.find((tool) => tool.name === name)?.inputSchema).toEqual(
        declared?.inputSchema,
      );
    }
    const playground = module.tools.at(-1)?.run;
    expect(playground?.template).toMatch(/^\/playground\?c=\{name\}&/);
    expect(playground?.names).toEqual(facts.componentNames);
  });
});
