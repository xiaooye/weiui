import { describe, expect, it } from "vitest";
import {
  AGENT_PATHS,
  type DiscoveryDocument,
  discoveryResponse,
  hasMarkdownTwin,
  headerRules,
  localeRedirects,
  MARKDOWN_ACCEPT,
  markdownPathOf,
  markdownRewrites,
  PAGE_VARY,
  ROOT_VARY_EXTRA,
  WEBMCP_LOADER,
} from "../agent-readiness";

/** How Next matches a `has` value (anchored) and how OpenNext does (not anchored, case kept). */
const next = (accept: string) => new RegExp(`^${MARKDOWN_ACCEPT}$`).test(accept);
const openNext = (accept: string) => new RegExp(MARKDOWN_ACCEPT).test(accept);

describe("Markdown negotiation", () => {
  it.each([
    ["text/markdown", true],
    ["text/markdown, text/html;q=0.9", true],
    ["text/html, text/markdown;q=0.5", true],
    ["text/plain, text/markdown; charset=utf-8", true],
    ["text/markdown;q=0, text/html", false],
    ["text/html, text/markdown; q=0.0", false],
    ["text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", false],
    ["*/*", false],
    ["", false],
  ])("Accept %j asks for Markdown: %s", (accept, wanted) => {
    expect(next(accept)).toBe(wanted);
    expect(openNext(accept)).toBe(wanted);
  });

  it("rewrites the documentation pages, and only those, to the Markdown route", () => {
    const rules = markdownRewrites();
    expect(rules.map((rule) => [rule.source, rule.destination])).toEqual([
      ["/", "/markdown"],
      ["/docs", "/markdown/docs"],
      ["/docs/:path+", "/markdown/docs/:path+"],
      ["/zh", "/markdown/zh"],
      ["/zh/docs", "/markdown/zh/docs"],
      ["/zh/docs/:path+", "/markdown/zh/docs/:path+"],
    ]);
    for (const rule of rules)
      expect(rule.has).toEqual([{ type: "header", key: "accept", value: MARKDOWN_ACCEPT }]);
  });

  it("names the twin of each page", () => {
    expect(markdownPathOf("/")).toBe("/index.md");
    expect(markdownPathOf("/docs/components/button")).toBe("/docs/components/button.md");
    expect(markdownPathOf("/zh")).toBe("/zh/index.md");
    expect(markdownPathOf("/zh/docs/components/button")).toBe("/zh/docs/components/button.md");
    expect(["/", "/docs", "/docs/tokens", "/zh", "/zh/docs/tokens"].every(hasMarkdownTwin)).toBe(
      true,
    );
    expect(["/zh/playground", "/zhongwen"].some(hasMarkdownTwin)).toBe(false);
    expect(["/playground", "/themes", "/documents"].some(hasMarkdownTwin)).toBe(false);
  });
});

describe("headers", () => {
  const rules = headerRules();
  const header = (source: string, key: string) =>
    rules.find((rule) => rule.source === source)?.headers.find((entry) => entry.key === key)?.value;

  it("sends the site links everywhere but Next's own assets", () => {
    const all = header("/:path((?!_next/).*)", "Link") ?? "";
    for (const rel of ["api-catalog", "service-desc", "service-doc", "describedby"])
      expect(all).toContain(`rel="${rel}"`);
    expect(all).toContain(`<${AGENT_PATHS.apiCatalog}>; rel="api-catalog"`);
    expect(all).not.toContain("alternate");
    expect(/^\/((?!_next\/).*)$/.test("/_next/static/x.js")).toBe(false);
  });

  it("points each documentation page at its twin and varies it on Accept as well as Next's own headers", () => {
    expect(header("/", "Link")).toContain('</index.md>; rel="alternate"; type="text/markdown"');
    expect(header("/docs", "Link")).toContain('</docs.md>; rel="alternate"');
    expect(header("/docs/:path+", "Link")).toContain('</docs/:path+.md>; rel="alternate"');
    expect(header("/zh", "Link")).toContain('</zh/index.md>; rel="alternate"');
    expect(header("/zh/docs/:path+", "Link")).toContain('</zh/docs/:path+.md>; rel="alternate"');
    for (const source of ["/docs", "/docs/:path+", "/zh", "/zh/docs", "/zh/docs/:path+"])
      expect(header(source, "Vary")).toBe(PAGE_VARY);
    // `/` alone also answers by the reader's language: a redirect a shared cache must not reuse.
    expect(header("/", "Vary")).toBe(`${PAGE_VARY}, ${ROOT_VARY_EXTRA}`);
    expect(rules.filter((rule) => rule.source === "/")).toHaveLength(1);
    expect(PAGE_VARY.split(", ")).toEqual([
      "rsc",
      "next-router-state-tree",
      "next-router-prefetch",
      "next-router-segment-prefetch",
      "Accept",
    ]);
  });
});

describe("discoveryResponse", () => {
  const document: DiscoveryDocument = {
    body: '{"a":1}\n',
    type: "application/json",
    etag: '"abc"',
  };
  const request = (method: string, headers: Record<string, string> = {}) =>
    new Request("https://ui.wei-dev.com/.well-known/x", { method, headers });

  it("answers with the body, its type, its entity tag, caching and open CORS", async () => {
    const response = discoveryResponse(request("GET"), document);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(document.body);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("etag")).toBe('"abc"');
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect(response.headers.get("access-control-expose-headers")).toBe("ETag");
  });

  it("answers 304 on a matching If-None-Match, no body for HEAD and 204 for a preflight", async () => {
    expect(
      discoveryResponse(request("GET", { "if-none-match": 'W/"x", "abc"' }), document).status,
    ).toBe(304);
    expect(discoveryResponse(request("GET", { "if-none-match": '"other"' }), document).status).toBe(
      200,
    );
    const head = discoveryResponse(request("HEAD"), document);
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    expect(discoveryResponse(request("OPTIONS"), document).status).toBe(204);
  });
});

describe("WEBMCP_LOADER", () => {
  /** Runs the loader against a fake page; returns what it tried to import. */
  function run(page: { document?: object; window?: object; navigator?: object }): string[] {
    const imported: string[] = [];
    const importer = (url: string) => {
      imported.push(url);
      return Promise.resolve({ start() {}, tools: [] });
    };
    const body = WEBMCP_LOADER.replace(/\bimport\(/, "__import(");
    new Function("document", "window", "navigator", "__import", body)(
      page.document ?? {},
      page.window ?? {},
      page.navigator ?? {},
      importer,
    );
    return imported;
  }
  const host = { registerTool() {} };

  it("loads the module only where a registration API exists", () => {
    expect(run({})).toEqual([]);
    expect(run({ document: { modelContext: {} } })).toEqual([]);
    expect(run({ document: { modelContext: host } })).toEqual([AGENT_PATHS.webmcp]);
    expect(run({ window: { toolManager: host } })).toEqual([AGENT_PATHS.webmcp]);
    expect(run({ navigator: { modelContext: host } })).toEqual([AGENT_PATHS.webmcp]);
  });
});

describe("language redirects", () => {
  const rules = localeRedirects();

  it("keeps English at the addresses it always had: /en is the unprefixed address, for good", () => {
    expect(rules.filter((rule) => rule.permanent)).toEqual([
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
    ]);
  });

  it("negotiates the home page and nothing else, the picked language before the browser's", () => {
    const negotiated = rules.filter((rule) => !rule.permanent);
    expect(negotiated.map((rule) => [rule.source, rule.destination])).toEqual([
      ["/", "/zh"],
      ["/", "/zh"],
    ]);
    const [picked, preferred] = negotiated;
    expect(picked?.has).toEqual([{ type: "cookie", key: "wui-locale", value: "zh" }]);
    expect(preferred?.has?.[0]).toMatchObject({ type: "header", key: "accept-language" });
    // With any picked language (English too) the browser's preference no longer redirects.
    expect(preferred?.missing).toEqual([{ type: "cookie", key: "wui-locale", value: undefined }]);
  });
});
