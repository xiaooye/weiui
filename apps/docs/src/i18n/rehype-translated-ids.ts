import { existsSync, readFileSync } from "node:fs";
import { headingIdsOf } from "../lib/internal-links";

/**
 * A rehype plugin for translated pages (`src/content/<locale>/…/page.mdx`): each Markdown heading
 * takes the id its English page gives the heading at the same place, before `rehype-slug` would
 * make one from the translated words. `/docs/theming#contrast-by-construction` is then the same
 * section at `/zh/docs/theming#contrast-by-construction`: links, the search index and the
 * language switch keep their anchors across languages. A translation whose headings do not line
 * up with the English page's fails the build (`pnpm i18n:status` says which page drifted).
 */

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const TRANSLATION = /^(.*)[\\/]src[\\/]content[\\/][^\\/]+[\\/](.+)$/;

function headings(node: HastNode, found: HastNode[] = []): HastNode[] {
  if (node.type === "element" && /^h[1-6]$/.test(node.tagName ?? "")) found.push(node);
  for (const child of node.children ?? []) headings(child, found);
  return found;
}

export default function rehypeTranslatedIds() {
  return (tree: HastNode, file: { path?: string }) => {
    const match = TRANSLATION.exec(file.path ?? "");
    if (!match?.[1] || !match[2]) return;
    const english = `${match[1]}/src/app/(en)/${match[2].replace(/\\/g, "/")}`;
    if (!existsSync(english)) return;
    const ids = headingIdsOf(readFileSync(english, "utf8"));
    const own = headings(tree);
    const levels = (list: readonly { level: number }[]) => list.map((each) => each.level).join("");
    const ownLevels = own.map((node) => ({ level: Number(node.tagName?.[1]) }));
    if (levels(ownLevels) !== levels(ids))
      throw new Error(
        `${file.path}: its headings (levels ${levels(ownLevels)}) do not line up with the English page's (${levels(ids)})`,
      );
    for (const [index, node] of own.entries()) {
      const id = ids[index]?.id;
      if (id !== undefined) node.properties = { ...node.properties, id };
    }
  };
}
