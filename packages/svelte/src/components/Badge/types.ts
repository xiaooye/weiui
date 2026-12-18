// Generated from packages/core/src/blueprint/components/badge.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5090553012564b48
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface BadgeProps
  extends Omit<SvelteHTMLElements["span"], "children" | "variant" | "color" | "size" | "child"> {
  variant?: "solid" | "soft" | "outline";
  color?: "primary" | "destructive" | "success" | "warning";
  size?: "sm" | "md" | "lg";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
