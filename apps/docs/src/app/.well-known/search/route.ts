import { MEDIA_TYPES } from "../../../lib/agent-readiness";
import { readPublicJson } from "../../../lib/public-asset";
import { contentSignals, contentSignalValue } from "../../../lib/robots";
import type { SearchEntry } from "../../../lib/search-index";
import { siteConfig } from "../../../lib/site-config";
import { searchMarkdown } from "../../../lib/site-search";

export const dynamic = "force-dynamic";

const CORS = { "access-control-allow-origin": "*" };

/**
 * Site search for agents (Cloudflare's Search for Agents format: Markdown results with sources and
 * relevance), over the search index the build writes. `q` missing or empty is a 400 in plain text,
 * not a page.
 */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query === "")
    return new Response("Add the query as ?q=, for example /.well-known/search?q=dialog\n", {
      status: 400,
      headers: { ...CORS, "content-type": "text/plain; charset=utf-8" },
    });
  const entries = await readPublicJson<SearchEntry[]>("/search-index.json");
  return new Response(searchMarkdown(entries, query, siteConfig.url), {
    headers: {
      ...CORS,
      "content-type": MEDIA_TYPES.markdown,
      "cache-control": "public, max-age=3600",
      "content-signal": contentSignalValue(contentSignals),
    },
  });
}
