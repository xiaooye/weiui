import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { headingIdsOf } from "../../lib/internal-links";
import rehypeTranslatedIds from "../rehype-translated-ids";

const translation = join(process.cwd(), "src", "content", "zh", "docs", "theming", "page.mdx");
const english = join(process.cwd(), "src", "app", "(en)", "docs", "theming", "page.mdx");

/** The headings of a page's source as the hast elements rehype would hand the plugin. */
const treeOf = (source: string) => ({
  type: "root",
  children: headingIdsOf(source).map(({ level }) => ({
    type: "element",
    tagName: `h${level}`,
    properties: {} as Record<string, unknown>,
    children: [],
  })),
});

describe("the ids of a translated page's headings", () => {
  it("counts repeated headings as the slugger does and skips code fences", () => {
    expect(headingIdsOf("# Page\n\n## Props\n\n```md\n## Not one\n```\n\n### Props\n")).toEqual([
      { level: 1, id: "page" },
      { level: 2, id: "props" },
      { level: 3, id: "props-1" },
    ]);
    // What rehype-slug makes of a tag in a code span, and of a real tag.
    expect(headingIdsOf("## Why `<Field>`?\n\n## A <em>real</em> tag\n")).toEqual([
      { level: 2, id: "why-field" },
      { level: 2, id: "a-real-tag" },
    ]);
  });

  it("are the English page's, by position", () => {
    const tree = treeOf(readFileSync(translation, "utf8"));
    rehypeTranslatedIds()(tree, { path: translation });
    const ids = tree.children.map((node) => node.properties.id);
    expect(ids).toEqual(headingIdsOf(readFileSync(english, "utf8")).map((heading) => heading.id));
    expect(ids).toContain("contrast-by-construction");
  });

  it("leaves a page that is not a translation alone", () => {
    const tree = treeOf("# One\n\n## Two\n");
    rehypeTranslatedIds()(tree, { path: english });
    expect(tree.children.every((node) => node.properties.id === undefined)).toBe(true);
  });

  it("fails the build when the headings do not line up", () => {
    const tree = treeOf("# One\n\n#### Four\n");
    expect(() => rehypeTranslatedIds()(tree, { path: translation })).toThrow(/do not line up/);
  });
});
