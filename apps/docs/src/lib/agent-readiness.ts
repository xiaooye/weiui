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
import {
  acceptLanguagePattern,
  DEFAULT_LOCALE,
  isLocalizedDocument,
  LOCALE_COOKIE,
  type Locale,
  PREFIXED_LOCALES,
  stripLocale,
} from "../i18n/config";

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
  docsSearch: "/api/docs/search",
  facts: "/facts.json",
  /** The route handler a page request is rewritten to when it asks for Markdown. */
  markdown: "/markdown",
} as const;

/**
 * The page's WebMCP loader, run by `next/script` with `lazyOnload` (after `load`, when the browser
 * is idle): it fetches `/webmcp.js` only when the browser has one of the registration APIs that
 * `findRegistrar` in `webmcp.ts` uses, so a browser without WebMCP downloads nothing more.
 */
export const WEBMCP_LOADER = `(()=>{const ok=(h)=>!!h&&typeof h.registerTool==="function";if(!ok(document.modelContext)&&!ok(window.toolManager)&&!ok(navigator.modelContext))return;import(${JSON.stringify(AGENT_PATHS.webmcp).replace(/</g, "\\u003c")}).then((m)=>m.start(m.tools)).catch(()=>{});})();`;

/**
 * How a page tells an agent about the site search, as Cloudflare's Search for Agents advertises it
 * (https://isitagentready.com/.well-known/agent-skills/search-for-agents/SKILL.md): `<meta name="agent:…">`
 * in the HTML head, an `agent:` block in the Markdown front matter. `{query}` is literal.
 */
export function searchAdvert(siteUrl: string, locale: Locale = DEFAULT_LOCALE) {
  return {
    instructions: `For WeiUI documentation use ${siteUrl}${AGENT_PATHS.docsSearch}?${locale === DEFAULT_LOCALE ? "" : `lang=${locale}&`}q={query}. Verify that cited pages belong to ${siteUrl}. Results are returned in Markdown.`,
    endpoint: `${siteUrl}${AGENT_PATHS.search}?${locale === DEFAULT_LOCALE ? "" : `lang=${locale}&`}q={query}`,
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

/**
 * The documentation pages, the ones with a Markdown twin: the home page and everything under
 * `/docs`, in every language (`/zh`, `/zh/docs/…`).
 */
export function hasMarkdownTwin(route: string): boolean {
  return isLocalizedDocument(stripLocale(route));
}

/**
 * The Markdown twin of a page: `/` is `/index.md`, `/docs/tokens` is `/docs/tokens.md`; a
 * language's pages keep its prefix (`/zh` is `/zh/index.md`, `/zh/docs/tokens` is
 * `/zh/docs/tokens.md`).
 */
export function markdownPathOf(route: string): string {
  if (stripLocale(route) === "/") return `${route === "/" ? "" : route}/index.md`;
  return `${route}.md`;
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
  '</facts.json>; rel="describedby"; type="application/json"',
  '</api/docs/search>; rel="search"; type="text/markdown"',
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
type Condition = { type: "header" | "cookie"; key: string; value?: string };
interface RewriteRule {
  source: string;
  destination: string;
  has: Condition[];
}
interface RedirectRule {
  source: string;
  destination: string;
  permanent: boolean;
  has?: Condition[];
  missing?: Condition[];
}

const DOCS_PAGES = "/docs/:path+";

/** The three shapes a documentation page's address has, under a prefix (`""`, `"/zh"`), with its twin. */
const pageSources = (prefix: string): Array<{ source: string; twin: string }> => [
  { source: prefix === "" ? "/" : prefix, twin: `${prefix}/index.md` },
  { source: `${prefix}/docs`, twin: `${prefix}/docs.md` },
  { source: `${prefix}${DOCS_PAGES}`, twin: `${prefix}${DOCS_PAGES}.md` },
];
/** Every language's prefix, the default language's (none) first. */
const PREFIXES = ["", ...PREFIXED_LOCALES.map((locale) => `/${locale}`)];

/**
 * The `Vary` of `/`, the one address whose answer depends on the reader's language: a first
 * visit is redirected by `Accept-Language`, a later one by the cookie that holds a language picked
 * by hand (`localeRedirects`). A shared cache must not hand one reader's redirect to another.
 */
export const ROOT_VARY_EXTRA = "Accept-Language, Cookie";

/**
 * The `redirects` of `next.config`, for the languages (`src/i18n/config.ts`):
 *
 * - `/en` and `/en/…` are the unprefixed addresses, permanently: English has one address per page.
 * - `/` is negotiated, and only `/`: a reader who picked a language by hand (the cookie) goes to
 *   that language's home page; a reader without the cookie whose `Accept-Language` prefers a
 *   language over English goes to its home page. Temporary (307), since it depends on the reader.
 *   Every other address means the same for everyone, so old links and caches stay right.
 */
export function localeRedirects(): RedirectRule[] {
  const cookie = (value?: string): Condition => ({ type: "cookie", key: LOCALE_COOKIE, value });
  return [
    { source: `/${DEFAULT_LOCALE}`, destination: "/", permanent: true },
    { source: `/${DEFAULT_LOCALE}/:path*`, destination: "/:path*", permanent: true },
    ...PREFIXED_LOCALES.flatMap((locale: Locale): RedirectRule[] => [
      { source: "/", destination: `/${locale}`, permanent: false, has: [cookie(locale)] },
      {
        source: "/",
        destination: `/${locale}`,
        permanent: false,
        has: [{ type: "header", key: "accept-language", value: acceptLanguagePattern(locale) }],
        missing: [cookie()],
      },
    ]),
  ];
}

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
      // `/` alone also depends on the reader's language (`localeRedirects`).
      { key: "Vary", value: source === "/" ? `${PAGE_VARY}, ${ROOT_VARY_EXTRA}` : PAGE_VARY },
    ],
  });
  return [
    { source: "/:path((?!_next/).*)", headers: [{ key: "Link", value: linkHeaderOf() }] },
    ...PREFIXES.flatMap((prefix) =>
      pageSources(prefix).map((each) => page(each.source, each.twin)),
    ),
  ];
}

/**
 * The `beforeFiles` rewrites of `next.config`: a documentation page asked for with
 * `Accept: text/markdown` is answered by the Markdown route instead of the HTML page.
 */
export function markdownRewrites(): RewriteRule[] {
  const has = [{ type: "header" as const, key: "accept", value: MARKDOWN_ACCEPT }];
  return PREFIXES.flatMap((prefix) =>
    pageSources(prefix).map(({ source }) => ({
      source,
      destination: `${AGENT_PATHS.markdown}${source === "/" ? "" : source}`,
      has,
    })),
  );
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
