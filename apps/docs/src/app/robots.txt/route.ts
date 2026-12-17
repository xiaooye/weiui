import { contentSignals, renderRobots } from "../../lib/robots";
import { siteConfig } from "../../lib/site-config";

export const dynamic = "force-static";

/** /robots.txt, written here rather than as Next's `robots.ts`, whose type has no Content-Signal line. */
export function GET(): Response {
  return new Response(renderRobots(siteConfig.url, contentSignals), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
