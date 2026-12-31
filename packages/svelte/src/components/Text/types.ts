// Generated from packages/core/src/blueprint/components/text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 6a4ec32a57384a43
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Body text in one of the type scale's sizes and colours. */
export interface TextProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "size"
    | "color"
    | "weight"
    | "leading"
    | "numeric"
    | "lines"
    | "wrap"
    | "align"
    | "focus"
    | "as"
  > {
  /** Its size on the type scale. */
  size?: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "4xl";
  /** Its colour token. */
  color?: "foreground" | "muted" | "primary" | "destructive" | "success" | "warning";
  /** Its weight. */
  weight?: "regular" | "medium" | "semibold" | "bold";
  /** The height of its lines. Unset: `normal`. */
  leading?: "tight" | "normal" | "relaxed" | "loose";
  /**
   * Figures of one width, so that a time or a count that changes does not move what is beside it.
   */
  numeric?: boolean;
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
  /**
   * For a line among others that take turns (a song's lyrics): `false` draws it faint and at
   * three quarters of its size, `true` brings it back, and it takes the room of its full size
   * either way. Left out, it is an ordinary text.
   */
  focus?: boolean;
  /** The element it is. */
  as?: "p" | "span" | "div";
  /** The content. */
  children?: Snippet;
}
