// Generated from packages/core/src/blueprint/components/skeleton.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5527ed6dcd98c416
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Where content is still loading: one block, or `count` of them; its content once `visible` is
 * off.
 */
export interface SkeletonProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "variant" | "visible" | "width" | "height" | "count"
  > {
  /** Its shape. */
  variant?: "text" | "circle" | "rect";
  /** Shown while on; the content stands in its place once it is off. */
  visible?: boolean;
  /** Its inline size: any CSS length, or a number of pixels. */
  width?: string | number;
  /** Its block size: any CSS length, or a number of pixels. */
  height?: string | number;
  /** How many blocks, one above another. */
  count?: number;
  /** The content. */
  children?: Snippet;
}
