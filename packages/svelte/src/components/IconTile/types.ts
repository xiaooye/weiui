// Generated from packages/core/src/blueprint/components/icon-tile.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated fdf8cefa3ff5e47d
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** An icon on a small ground of its color: the sign of a service, or of a group of settings. */
export interface IconTileProps
  extends Omit<
    SvelteHTMLElements["span"],
    "children" | "color" | "size" | "shape" | "variant" | "child"
  > {
  /** The color of its ground, any CSS color. Default: the theme's accent. */
  color?: string;
  /** @remarks 18, 38 or 48 pixels. */
  size?: "sm" | "md" | "lg";
  /** @remarks `round` is a circle, for a sign that says how something is. */
  shape?: "box" | "round";
  /** @remarks `soft` is as quiet as a control, and only the icon has the color. */
  variant?: "solid" | "soft";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
