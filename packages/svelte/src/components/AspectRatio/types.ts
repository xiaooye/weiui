// Generated from packages/core/src/blueprint/components/aspect-ratio.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 34aff0db0924db75
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Holds its content to one ratio of width to height. */
export interface AspectRatioProps
  extends Omit<SvelteHTMLElements["div"], "children" | "ratio" | "child"> {
  /** The ratio, width over height. */
  ratio?: number;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
