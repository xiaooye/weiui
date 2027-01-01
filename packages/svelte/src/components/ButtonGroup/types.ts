// Generated from packages/core/src/blueprint/components/button-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated fbe8a41f2d2df120
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * A row of buttons that belong together: an ARIA group, not a toolbar (no arrow keys). Its
 * buttons take its size while they have none of their own.
 */
export interface ButtonGroupProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "orientation" | "variant" | "size" | "child"
  > {
  /** Whether its buttons sit in a row or a column. */
  orientation?: "horizontal" | "vertical";
  /** `attached` joins the buttons; `spaced` keeps each one's corners, with a gap. */
  variant?: "attached" | "spaced";
  /** The size of each button that gives none of its own. */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
