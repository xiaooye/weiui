// Generated from packages/core/src/blueprint/components/visually-hidden.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5e04a1a1fc401f2d
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Read by assistive technology, and not shown. */
export interface VisuallyHiddenProps
  extends Omit<SvelteHTMLElements["span"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
