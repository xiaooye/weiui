// Generated from packages/core/src/blueprint/components/prose.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 47b1da99569e117d
import type { ProsePhrase, ProseSize } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ProseProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "mark"
    | "phrases"
    | "onPhrase"
    | "wrap"
    | "fontFamily"
    | "leading"
    | "size"
    | "measure"
    | "indent"
    | "selection"
  > {
  /**
   * The words to mark, as the sentence being read aloud: `from` one character up to another,
   * counted through the article's text, where a paragraph follows another with nothing between.
   */
  mark?: ProsePhrase;
  /**
   * Its phrases, counted as `mark` is, for one that comes with them: `onPhrase` then tells the
   * place in this list. Without them, each sentence of a block is one.
   */
  phrases?: readonly ProsePhrase[];
  /**
   * Called when a phrase is pressed, with which it is, from 0, and where: not for a press on a
   * link or a control in it, nor for one that selects words or lets go of them. The keyboard has
   * no part in it: give those who use one a button that does the same.
   */
  onPhrase?: (index: number, phrase: ProsePhrase) => void;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** Font family for the article. Unset: inherit the surrounding typeface. */
  fontFamily?: "sans" | "serif" | "mono" | "display";
  /** Line height from the type scale. Unset: follow size and indent. */
  leading?: "tight" | "snug" | "normal" | "relaxed" | "loose";
  /**
   * How big its words are, and what goes with that: `base` for a post, `lg` for an article, `xl`
   * for a book, or a number of pixels its reader picked, which grows with the browser's own text
   * size.
   */
  size?: ProseSize;
  /**
   * The widest its lines may be, as a CSS length (`36em` is 36 Chinese characters) or a number of
   * pixels; it then stands in the middle. Unset: as wide as what it is in.
   */
  measure?: string | number;
  /**
   * Set as a book: each paragraph begins two characters in and follows the last with no room
   * between, its lines even at both edges.
   */
  indent?: boolean;
  /** The content. */
  children?: Snippet;
  /** The content of its selection slot. */
  selection?: Snippet<[{ text: string }]>;
}
