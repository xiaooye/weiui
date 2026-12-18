import { join } from "node:path";
import type { MetadataRoute } from "next";
import { alternatesOf, isLocalizedRoute, localizePath, PREFIXED_LOCALES } from "../i18n/config";
import { isTranslated } from "../i18n/content";
import { listRoutes } from "../lib/routes";
import { siteConfig } from "../lib/site-config";

export const dynamic = "force-static";

/**
 * /sitemap.xml: every page of the site, read from the route tree when the site is built, in every
 * language that has it. A page and its translations name each other (`hreflang`, with
 * `x-default`); a page shown in English under another language's address is not listed, since
 * its canonical address is the English one.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = listRoutes(join(process.cwd(), "src", "app"));
  const url = (path: string) => `${siteConfig.url}${path}`;
  return routes.flatMap((route) => {
    if (!isLocalizedRoute(route)) return [{ url: url(route) }];
    const locales = PREFIXED_LOCALES.filter((locale) => isTranslated(route, locale));
    // Next writes a trailing-slash-free URL for the home page of the site itself: keep `/` as it was.
    const languages = Object.fromEntries(
      Object.entries(alternatesOf(route, siteConfig.url))
        .filter(
          ([, href]) =>
            href === url(route === "/" ? "" : route) ||
            locales.some((locale) => href === url(localizePath(route, locale))),
        )
        .map(([hreflang, href]) => [
          hreflang,
          route === "/" && href === siteConfig.url ? url("/") : href,
        ]),
    );
    return [
      { url: url(route), alternates: { languages } },
      ...locales.map((locale) => ({
        url: url(localizePath(route, locale)),
        alternates: { languages },
      })),
    ];
  });
}
