import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import createMDX from "@next/mdx";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkPageMetadata from "./scripts/remark-page-metadata.mjs";
import remarkPublicNames from "./scripts/remark-public-names.mjs";
import { LOCALE_INFO, LOCALES } from "./src/i18n/config";
import rehypeTranslatedIds from "./src/i18n/rehype-translated-ids";
import {
  headerRules,
  linkHeaderOf,
  localeRedirects,
  markdownPathOf,
  markdownRewrites,
} from "./src/lib/agent-readiness";

/** Each language's `hreflang` and URL prefix, the default language first: what a page's alternates are built from. */
const languages = LOCALES.map((locale, index) => ({
  locale,
  hreflang: LOCALE_INFO[locale].hreflang,
  prefix: index === 0 ? "" : `/${locale}`,
}));

const withMDX = createMDX({
  options: {
    remarkPlugins: [remarkGfm, remarkPublicNames, [remarkPageMetadata, { languages }]],
    rehypePlugins: [
      // Before rehype-slug, which leaves a heading that has an id alone.
      rehypeTranslatedIds,
      rehypeSlug,
      [
        rehypePrettyCode,
        {
          theme: {
            light: "vitesse-light",
            dark: "vitesse-dark",
          },
          keepBackground: false,
        },
      ],
    ],
  },
});

const nextConfig = {
  // A second copy of a build can be served beside a build in progress (`NEXT_DIST_DIR=.next-view`).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  pageExtensions: ["tsx", "ts", "mdx"],
  experimental: {
    optimizePackageImports: ["@weiui/react"],
  },
  // Agent readiness (docs/design/agent-readiness.md): a documentation page asked for with
  // `Accept: text/markdown` answers Markdown, and every page points agents at the site's
  // machine-readable entry points in its `Link` header.
  // Languages (src/i18n/config.ts): `/en/…` is the unprefixed address, for good; `/` sends a
  // first visit that prefers another language, or a reader who picked one, to that language.
  async redirects() {
    return localeRedirects();
  },
  async rewrites() {
    return { beforeFiles: markdownRewrites(), afterFiles: [], fallback: [] };
  },
  async headers() {
    const rules = headerRules();
    const manifest = resolve("public/search-manifest.json");
    if (existsSync(manifest)) {
      const { siteUrl, pages } = JSON.parse(readFileSync(manifest, "utf8"));
      for (const route of Object.keys(pages)) {
        rules.push({
          source: markdownPathOf(route),
          headers: [
            { key: "Link", value: `${linkHeaderOf()}, <${siteUrl}${route}>; rel="canonical"` },
            { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          ],
        });
      }
    }
    return rules;
  },
  // The remote MCP endpoint (src/app/mcp) runs the MCP package's source, which imports its own
  // modules with the `.js` extension of its build output (NodeNext style): resolve those to `.ts`,
  // in that folder only.
  webpack(
    config: { module: { rules: unknown[] }; ignoreWarnings?: unknown[] },
    { isServer }: { isServer: boolean },
  ) {
    // MDX plugins are passed in as functions. Track their files even when the page text is unchanged.
    config.module.rules.push({
      test: /\.mdx$/,
      enforce: "pre",
      loader: resolve(process.cwd(), "scripts/mdx-dependencies.cjs"),
    });
    // @next/mdx uses the Pages SWC loader for App Router pages (vercel/next.js#91735).
    // These MDX files export server metadata. Clone only their loader, never the shared default.
    if (isServer) {
      type Loader = { loader?: string; options?: { bundleLayer?: string; esm?: boolean } };
      for (const rule of config.module.rules as { test?: RegExp; use?: Loader[] }[]) {
        if (
          !(rule?.test instanceof RegExp) ||
          !rule.test.test("page.mdx") ||
          !Array.isArray(rule.use) ||
          !rule.use.some((item) => item?.loader?.includes("mdx-js-loader"))
        )
          continue;
        rule.use = rule.use.map((item) =>
          item?.loader?.includes("next-swc-loader") &&
          item.options &&
          item.options.bundleLayer == null
            ? { ...item, options: { ...item.options, bundleLayer: "rsc", esm: true } }
            : item,
        );
      }
    }
    // `tokens.ts` finds the installed token file with `createRequire(...).resolve(<expression>)`;
    // the endpoint passes its tokens in and never calls it, so webpack's note that it cannot
    // follow the expression is not a problem here.
    config.ignoreWarnings = [
      ...(config.ignoreWarnings ?? []),
      { module: /packages[\\/]mcp[\\/]src[\\/]tokens\.ts$/, message: /Critical dependency/ },
    ];
    config.module.rules.push({
      test: /\.ts$/,
      include: resolve(import.meta.dirname, "..", "..", "packages", "mcp", "src"),
      resolve: { extensionAlias: { ".js": [".ts", ".js"] } },
    });
    return config;
  },
};

export default withMDX(nextConfig);
