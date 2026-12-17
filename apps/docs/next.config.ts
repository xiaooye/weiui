import createMDX from "@next/mdx";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkPublicNames from "./scripts/remark-public-names.mjs";

const withMDX = createMDX({
  options: {
    remarkPlugins: [remarkGfm, remarkPublicNames],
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
  pageExtensions: ["tsx", "ts", "mdx"],
  experimental: {
    optimizePackageImports: ["@weiui/react"],
  },
};

export default withMDX(nextConfig);
