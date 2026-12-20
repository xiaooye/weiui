// Generated from packages/core/src/blueprint/components/badge.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 26b92de669a77f1c
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface BadgeProps
  extends Omit<SvelteHTMLElements["span"], "children" | "variant" | "color" | "size" | "child"> {
  /** @remarks Visual treatment of the badge: solid, soft or outlined. */
  variant?: "solid" | "soft" | "outline";
  /** @remarks Semantic color of the badge. */
  color?: "primary" | "destructive" | "success" | "warning";
  /** @remarks Badge height, padding and typography scale. */
  size?: "sm" | "md" | "lg";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
