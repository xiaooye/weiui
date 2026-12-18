/**
 * What every MDX page exports beside its content: the metadata `scripts/remark-page-metadata.mjs`
 * adds (a page may export its own instead).
 */
declare module "*.mdx" {
  export const metadata: { title: string; description: string };
}
