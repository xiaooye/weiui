// Generated from packages/core/src/blueprint/components/stack.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated e834ae1a31c91771
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface StackProps
  extends Omit<SvelteHTMLElements["div"], "children" | "gap" | "direction" | "wrap" | "child"> {
  /** The gap between children: a spacing token step (0–8). */
  gap?: number;
  direction?: "column" | "row";
  wrap?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
