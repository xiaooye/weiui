// Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 8d8e3d8bb70e11d4
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps
  extends Omit<SvelteHTMLElements["div"], "children" | "level" | "size" | "lines"> {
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
  /** The content. */
  children?: Snippet;
}
