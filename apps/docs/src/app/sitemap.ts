import { join } from "node:path";
import type { MetadataRoute } from "next";
import { listRoutes } from "../lib/routes";
import { siteConfig } from "../lib/site-config";

export const dynamic = "force-static";

/** /sitemap.xml: every page of the site, read from the route tree when the site is built. */
export default function sitemap(): MetadataRoute.Sitemap {
  return listRoutes(join(process.cwd(), "src", "app")).map((path) => ({
    url: `${siteConfig.url}${path}`,
  }));
}
