// Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 9b01d3ec762d5707
import type { HeadingAt } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "level" | "size" | "at" | "lines" | "wrap" | "align"
  > {
  /** Its level in the page's outline. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The level it looks like, where its place in the outline asks for another size. Default: its
   * `level`. `display` is larger than any of them, for the first words of a page.
   */
  size?: 2 | 3 | 4 | 5 | "display";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `size`.
   */
  at?: HeadingAt;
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
