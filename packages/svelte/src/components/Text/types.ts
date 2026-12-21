// Generated from packages/core/src/blueprint/components/text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 56808ad0f1027215
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Body text in one of the type scale's sizes and colours. */
export interface TextProps
  extends Omit<SvelteHTMLElements["div"], "children" | "size" | "color" | "weight" | "as"> {
  /** Its size on the type scale. */
  size?: "xs" | "sm" | "base" | "lg" | "xl";
  /** Its colour token. */
  color?: "foreground" | "muted" | "primary" | "destructive" | "success";
  /** Its weight. */
  weight?: "regular" | "medium" | "semibold" | "bold";
  /** The element it is. */
  as?: "p" | "span" | "div";
  /** The content. */
  children?: Snippet;
}
