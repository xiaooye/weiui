import { LOCALE_INFO, PREFIXED_LOCALES } from "../../../i18n/config";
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
 * not a page. `lang` (a language's URL prefix or its tag: `zh`, `zh-CN`) searches that language's
 * index, whose results are its own addresses. Infer Chinese for Han queries without an explicit locale.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  if (query.length > 256)
    return new Response("Limit the search query to 256 characters.", {
      status: 400,
      headers: CORS,
    });
  const lang =
    params.get("lang")?.toLowerCase() ?? (/\p{Script=Han}/u.test(query) ? "zh" : undefined);
  const locale = PREFIXED_LOCALES.find(
    (each) => each === lang || LOCALE_INFO[each].lang.toLowerCase() === lang,
  );
  if (query === "")
    return new Response("Add the query as ?q=, for example /.well-known/search?q=dialog\n", {
      status: 400,
      headers: { ...CORS, "content-type": "text/plain; charset=utf-8" },
    });
  const entries = await readPublicJson<SearchEntry[]>(
    locale ? `/${locale}/search-index.json` : "/search-index.json",
  );
  return new Response(searchMarkdown(entries, query, siteConfig.url), {
    headers: {
      ...CORS,
      "content-type": MEDIA_TYPES.markdown,
      "cache-control": "public, max-age=3600",
      "content-language": locale ? LOCALE_INFO[locale].lang : "en",
      "x-robots-tag": "noindex, follow",
      "content-signal": contentSignalValue(contentSignals),
    },
  });
}
