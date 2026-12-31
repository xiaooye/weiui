// Generated from packages/core/src/blueprint/components/collapse.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated df28f2c81e487d6a
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Opens and closes a part of the page in its place, what stands below moving along. The button
 * that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
 */
export interface CollapseProps extends Omit<SvelteHTMLElements["div"], "children" | "open"> {
  /** Whether what it holds shows. */
  open?: boolean;
  /** The content. */
  children?: Snippet;
}
