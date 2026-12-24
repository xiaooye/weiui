import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Pages, component metadata and the sitemap are generated at build time.
// The Worker has the ASSETS binding, but no checkout to render them from.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  // The middleware answers with the built page and the server code is not loaded. Partial
  // prerendering (PPR) would rule this out; the site does not use it.
  enableCacheInterception: true,
});
