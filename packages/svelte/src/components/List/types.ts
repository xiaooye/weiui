// Generated from packages/core/src/blueprint/components/list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c1ba88dd65d7e404
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Items one above another, their ends lined up, a thin line between rows. Give it a name. */
export interface ListProps
  extends Omit<SvelteHTMLElements["div"], "children" | "density" | "label" | "child"> {
  /**
   * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
   * beside two lines, `relaxed` for longer text beside a picture, level with its top.
   */
  density?: "dense" | "comfortable" | "relaxed";
  /** What the items are, for a screen reader. */
  label?: string;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
