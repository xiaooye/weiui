import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Pages, component metadata and the sitemap are generated at build time.
// The Worker has the ASSETS binding, but no checkout to render them from.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
