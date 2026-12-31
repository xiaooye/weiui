// Generated from packages/core/src/blueprint/components/container.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 769cbf489259782f
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Centres its content and bounds its width. */
export interface ContainerProps
  extends Omit<SvelteHTMLElements["div"], "children" | "padding" | "maxWidth" | "child"> {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** Its greatest inline size: any CSS length ("80ch", "1200px"). */
  maxWidth?: string;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
