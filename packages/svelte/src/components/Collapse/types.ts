// Generated from packages/core/src/blueprint/components/collapse.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 2eff325bca214908
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export interface CollapseProps
  extends Omit<SvelteHTMLElements["div"], "children" | "open" | "maxAnimated"> {
  /** Whether what it holds shows. */
  open?: boolean;
  /**
   * The tallest content it moves for, in pixels: taller, it opens and closes at once, since more
   * of the page would move than an eye can follow.
   */
  maxAnimated?: number;
  /** The content. */
  children?: Snippet;
}
