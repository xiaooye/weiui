// Generated from packages/core/src/blueprint/components/grid.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f57646e514336d62
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Lays its content out in equal columns. */
export interface GridProps
  extends Omit<SvelteHTMLElements["div"], "children" | "columns" | "gap" | "child"> {
  /** The number of equal columns, or a `grid-template-columns` value as written. */
  columns?: string | number;
  /** The gap between its items: a spacing token step (0–8). */
  gap?: number;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
