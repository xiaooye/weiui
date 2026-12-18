import { resolve } from "node:path";
import createMDX from "@next/mdx";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkPageMetadata from "./scripts/remark-page-metadata.mjs";
import remarkPublicNames from "./scripts/remark-public-names.mjs";
import { headerRules, markdownRewrites } from "./src/lib/agent-readiness";

const withMDX = createMDX({
  options: {
    remarkPlugins: [remarkGfm, remarkPublicNames, remarkPageMetadata],
    rehypePlugins: [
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
  async rewrites() {
    return { beforeFiles: markdownRewrites(), afterFiles: [], fallback: [] };
  },
  async headers() {
    return headerRules();
  },
  // The remote MCP endpoint (src/app/mcp) runs the MCP package's source, which imports its own
  // modules with the `.js` extension of its build output (NodeNext style): resolve those to `.ts`,
  // in that folder only.
  webpack(config: { module: { rules: unknown[] }; ignoreWarnings?: unknown[] }) {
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
