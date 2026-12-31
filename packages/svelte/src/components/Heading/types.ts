// Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated cb28bb26ad8782a9
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "level" | "size" | "lines" | "wrap" | "align"
  > {
  /** Its level in the page's outline. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The level it looks like, where its place in the outline asks for another size. Default: its
   * `level`. `display` is larger than any of them, for the first words of a page.
   */
  size?: 2 | 3 | 4 | 5 | "display";
  /**
   * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search of
   * the page and a copy still have all of it.
   */
  lines?: number;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** The side its lines are set on, in the direction of the text. */
  align?: "start" | "center" | "end";
  /** The content. */
  children?: Snippet;
}
