/**
 * Where the site answers agents, and the HTTP rules that point them there: Markdown negotiation,
 * the `Link` header, the discovery documents. Free of Node and React imports, so `next.config.ts`,
 * the route handlers and the build script share it. What each item is and which specification it
 * follows: `docs/design/agent-readiness.md`.
 */

import {
  NEXT_ROUTER_PREFETCH_HEADER,
  NEXT_ROUTER_SEGMENT_PREFETCH_HEADER,
  NEXT_ROUTER_STATE_TREE_HEADER,
  RSC_HEADER,
} from "next/dist/client/components/app-router-headers";

export const AGENT_PATHS = {
  /** RFC 9727 API catalog (https://www.rfc-editor.org/rfc/rfc9727). */
  apiCatalog: "/.well-known/api-catalog",
  /** The remote MCP server, Streamable HTTP, stateless. */
  mcp: "/mcp",
  /** MCP Server Card at the location SEP-2127 reserves: `<streamable-http-url>/server-card`. */
  serverCard: "/mcp/server-card",
  /** The same card where Cloudflare's agent-readiness check looks for it. */
  serverCardWellKnown: "/.well-known/mcp/server-card.json",
  /** AI Catalog (https://github.com/Agent-Card/ai-catalog), the card's discovery document. */
  aiCatalog: "/.well-known/ai-catalog.json",
  /** Agent Skills discovery index, v0.2.0 (https://github.com/cloudflare/agent-skills-discovery-rfc). */
  skillsIndex: "/.well-known/agent-skills/index.json",
  /** Where the skill archives the index points to are served. */
  skillsDir: "/agent-skills",
  /** Auth.md (https://github.com/workos/auth.md): here, the statement that nothing needs a sign-in. */
  authMd: "/auth.md",
  /** The in-page tools for a browser's agent (WebMCP), loaded only where the browser has the API. */
  webmcp: "/webmcp.js",
  /** The offline docs bundle the MCP server's resources serve, as one JSON object of files. */
  offlineDocs: "/offline-docs.json",
  /** Personal Agent Protocol discovery (https://personalagentprotocol.org/docs/1.0/spec#discovery). */
  poppy: "/.well-known/poppy.json",
  /** Site search for agents: `?q=` answers with the best matching pages as Markdown. */
  search: "/.well-known/search",
  /** The route handler a page request is rewritten to when it asks for Markdown. */
  markdown: "/markdown",
} as const;

/**
 * The page's WebMCP loader, run by `next/script` with `lazyOnload` (after `load`, when the browser
 * is idle): it fetches `/webmcp.js` only when the browser has one of the registration APIs that
 * `findRegistrar` in `webmcp.ts` uses, so a browser without WebMCP downloads nothing more.
 */
export const WEBMCP_LOADER = `(()=>{const ok=(h)=>!!h&&typeof h.registerTool==="function";if(!ok(document.modelContext)&&!ok(window.toolManager)&&!ok(navigator.modelContext))return;import(${JSON.stringify(AGENT_PATHS.webmcp)}).then((m)=>m.start(m.tools)).catch(()=>{});})();`;

/**
 * How a page tells an agent about the site search, as Cloudflare's Search for Agents advertises it
 * (https://isitagentready.com/.well-known/agent-skills/search-for-agents/SKILL.md): `<meta name="agent:…">`
 * in the HTML head, an `agent:` block in the Markdown front matter. `{query}` is literal.
 */
export function searchAdvert(siteUrl: string) {
  return {
    instructions:
      "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.",
    endpoint: `${siteUrl}${AGENT_PATHS.search}?q={query}`,
    method: "GET",
    documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/",
  } as const;
}

export const MEDIA_TYPES = {
  markdown: "text/markdown; charset=utf-8",
  /** RFC 9727 §4.2: the Linkset format, with the API-catalog profile. */
  apiCatalog: 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
  /** The Server Card discovery document (experimental-ext-server-card, docs/discovery.md). */
  serverCard: "application/mcp-server-card+json",
  json: "application/json",
} as const;

/**
 * An `Accept` header that lists `text/markdown` with a weight above zero, as a regular expression
 * a `has` condition of `next.config` can hold (Next anchors it, OpenNext does not: it is written to
 * work both ways). Weights are not compared: browsers never list `text/markdown`, and an agent
 * that lists it wants it (https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/).
 */
export const MARKDOWN_ACCEPT =
  "(?!.*text/markdown\\s*;\\s*q\\s*=\\s*0(?:\\.0*)?\\s*(?:[,;].*)?$).*text/markdown.*";

/** The documentation pages, the ones with a Markdown twin: the home page and everything under `/docs`. */
export function hasMarkdownTwin(route: string): boolean {
  return route === "/" || route === "/docs" || route.startsWith("/docs/");
}

/** The Markdown twin of a page: `/` is `/index.md`, `/docs/tokens` is `/docs/tokens.md`. */
export function markdownPathOf(route: string): string {
  return route === "/" ? "/index.md" : `${route}.md`;
}

/**
 * The links every page sends in its `Link` header (RFC 8288), relative to the site: the API
 * catalog (RFC 9727 §3), the MCP server's description (`service-desc`, RFC 8631), the page that
 * documents the agent interfaces (`service-doc`) and llms.txt (`describedby`).
 */
export const SITE_LINKS: readonly string[] = [
  `<${AGENT_PATHS.apiCatalog}>; rel="api-catalog"`,
  `<${AGENT_PATHS.serverCard}>; rel="service-desc"; type="${MEDIA_TYPES.serverCard}"`,
  '</docs/ai-guide>; rel="service-doc"; type="text/html"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
];

/** The `Link` header of a page: the site links, and its Markdown twin as an alternate. */
export function linkHeaderOf(markdownPath?: string): string {
  const alternate =
    markdownPath === undefined ? [] : [`<${markdownPath}>; rel="alternate"; type="text/markdown"`];
  return [...SITE_LINKS, ...alternate].join(", ");
}

interface HeaderRule {
  source: string;
  headers: Array<{ key: string; value: string }>;
}
interface RewriteRule {
  source: string;
  destination: string;
  has: Array<{ type: "header"; key: string; value: string }>;
}

const DOCS_PAGES = "/docs/:path+";

/**
 * The `Vary` of a documentation page: the request headers Next's app router varies a page on,
 * and `Accept`, because the same URL answers HTML or Markdown. Next's own list is taken from
 * Next, not copied: on Cloudflare, OpenNext lets a `next.config` header replace the one the page
 * sets (`mergeHeadersPriority: "middleware"`, its default), so this value is the whole header.
 * `next start` instead keeps the page's own `Vary` (the app-page handler sets it after the config
 * headers), so there the HTML says only Next's part; the Markdown answer always says `Accept`.
 */
export const PAGE_VARY = [
  RSC_HEADER,
  NEXT_ROUTER_STATE_TREE_HEADER,
  NEXT_ROUTER_PREFETCH_HEADER,
  NEXT_ROUTER_SEGMENT_PREFETCH_HEADER,
  "Accept",
].join(", ");

/**
 * The `headers` of `next.config`: every response but Next's own assets gets the site links; the
 * documentation pages also name their Markdown twin and vary on `Accept`. A later rule replaces
 * an earlier one's header of the same name.
 */
export function headerRules(): HeaderRule[] {
  const page = (source: string, twin: string): HeaderRule => ({
    source,
    headers: [
      { key: "Link", value: linkHeaderOf(twin) },
      { key: "Vary", value: PAGE_VARY },
    ],
  });
  return [
    { source: "/:path((?!_next/).*)", headers: [{ key: "Link", value: linkHeaderOf() }] },
    page("/", markdownPathOf("/")),
    page("/docs", markdownPathOf("/docs")),
    page(DOCS_PAGES, `${DOCS_PAGES}.md`),
  ];
}

/**
 * The `beforeFiles` rewrites of `next.config`: a documentation page asked for with
 * `Accept: text/markdown` is answered by the Markdown route instead of the HTML page.
 */
export function markdownRewrites(): RewriteRule[] {
  const has = [{ type: "header" as const, key: "accept", value: MARKDOWN_ACCEPT }];
  return [
    { source: "/", destination: AGENT_PATHS.markdown, has },
    { source: "/docs", destination: `${AGENT_PATHS.markdown}/docs`, has },
    { source: DOCS_PAGES, destination: `${AGENT_PATHS.markdown}${DOCS_PAGES}`, has },
  ];
}

/** A discovery document as the build wrote it: the body, its media type and its entity tag. */
export interface DiscoveryDocument {
  body: string;
  type: string;
  etag: string;
}

/**
 * The response for a discovery document: public and read-only, so any origin may read it (as the
 * Server Card discovery rules ask: CORS, `Cache-Control`, an `ETag` and `304` on a match).
 */
export function discoveryResponse(request: Request, document: DiscoveryDocument): Response {
  const headers = {
    "content-type": document.type,
    etag: document.etag,
    "cache-control": "public, max-age=3600",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, HEAD, OPTIONS",
    "access-control-allow-headers": "Content-Type, If-None-Match",
    "access-control-expose-headers": "ETag",
  };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  const match = request.headers
    .get("if-none-match")
    ?.split(",")
    .some((tag) => tag.trim() === document.etag);
  if (match) return new Response(null, { status: 304, headers });
  return new Response(request.method === "HEAD" ? null : document.body, { headers });
}
