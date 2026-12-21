import { localeChoice } from "../../i18n/choose";

export const dynamic = "force-dynamic";

/**
 * Records a language picked by hand and returns to the page in that language (`src/i18n/choose.ts`).
 * The redirect is a 303 with a relative `Location`, so it holds behind any proxy, and the answer is
 * never stored: it depends on the request alone and sets a cookie.
 */
export function GET(request: Request): Response {
  const { location, cookie } = localeChoice(new URL(request.url));
  const headers = new Headers({
    location,
    "cache-control": "no-store",
    "x-robots-tag": "noindex",
  });
  if (cookie !== undefined) headers.set("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}
