import type { Metadata } from "next";
import { searchAdvert } from "../lib/agent-readiness";
import { siteConfig } from "../lib/site-config";
import { alternatesOf, type Locale, localizePath } from "./config";
import { messagesOf } from "./index";

/** What every page of a language starts from: the site's title and description in it, and where relative URLs resolve. */
export function siteMetadata(locale: Locale): Metadata {
  const messages = messagesOf(locale);
  return {
    metadataBase: new URL(siteConfig.url),
    title: messages.site.title,
    description: messages.site.description,
    // The site search for agents, as `<meta name="agent:…">` (see `searchAdvert`).
    other: Object.fromEntries(
      Object.entries(searchAdvert(siteConfig.url, locale)).map(([key, value]) => [
        `agent:${key}`,
        value,
      ]),
    ),
  };
}

/**
 * A localized page's `alternates`: its own address as the canonical one, and `hreflang` for every
 * language, with `x-default`. For a page shown in a language it is not translated into, pass
 * `translated: false`: the canonical address is then the default language's, and no language is
 * claimed.
 */
export function pageAlternates(
  route: string,
  locale: Locale,
  translated = true,
): NonNullable<Metadata["alternates"]> {
  if (!translated) return { canonical: route };
  return {
    canonical: localizePath(route, locale),
    languages: alternatesOf(route, siteConfig.url),
  };
}

/** Metadata for a public page, including its canonical address and social preview. */
export function pageMetadata(
  route: string,
  locale: Locale,
  { title, description }: { title: string; description: string },
  translated = true,
): Metadata {
  const alternates = pageAlternates(route, locale, translated);
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title,
      description,
      url: translated ? localizePath(route, locale) : route,
      locale: translated && locale === "zh" ? "zh_CN" : "en_US",
    },
    twitter: { card: "summary", title, description },
  };
}
