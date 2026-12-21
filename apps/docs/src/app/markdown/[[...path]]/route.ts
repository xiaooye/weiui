import {
  hasMarkdownTwin,
  linkHeaderOf,
  MEDIA_TYPES,
  markdownPathOf,
} from "../../../lib/agent-readiness";
import { readPublicAsset } from "../../../lib/public-asset";
import { contentSignals, contentSignalValue } from "../../../lib/robots";
import { siteConfig } from "../../../lib/site-config";

export const dynamic = "force-dynamic";

/**
 * The Markdown of a documentation page, for a request to the page's own URL that asks for
 * `Accept: text/markdown` (`next.config` rewrites it here). The text is the page's Markdown twin,
 * the same file its `.md` URL serves, built from the page's MDX source. `Vary: Accept` because the
 * page URL answers HTML or Markdown; `Content-Signal` repeats robots.txt's policy on the response,
 * as Cloudflare's Markdown for Agents does
 * (https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path?: string[] }> },
): Promise<Response> {
  const { path = [] } = await params;
  const requested = `/${path.join("/")}`;
  // An explicit .md request with Accept: text/markdown also matches the docs rewrite.
  const route = requested.replace(/\.md$/, "");
  if (!/^\/(?:[\w-]+(?:\/[\w-]+)*)?$/.test(route)) return new Response(null, { status: 404 });
  const file = markdownPathOf(route);
  const text = hasMarkdownTwin(route) ? await readPublicAsset(file) : undefined;
  if (text === undefined)
    return new Response(`No Markdown for ${route}\n`, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8", vary: "Accept" },
    });
  return new Response(text, {
    headers: {
      "content-type": MEDIA_TYPES.markdown,
      vary: "Accept",
      link: `${linkHeaderOf()}, <${siteConfig.url}${route}>; rel="canonical"`,
      "content-signal": contentSignalValue(contentSignals),
      "cache-control": "public, max-age=3600",
    },
  });
}
