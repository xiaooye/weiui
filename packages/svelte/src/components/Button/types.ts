// Generated from packages/core/src/blueprint/components/button.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated e16ec684381c6ee1
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ButtonProps
  extends Omit<
    SvelteHTMLElements["button"],
    | "children"
    | "size"
    | "disabled"
    | "loading"
    | "iconOnly"
    | "variant"
    | "color"
    | "fullWidth"
    | "startIcon"
    | "endIcon"
    | "child"
  > {
  /** Its size. Default: its ButtonGroup's, else `md`. */
  size?: "sm" | "md" | "lg" | "xl" | "icon";
  /** Out of reach: no press, and not in the tab order. */
  disabled?: boolean;
  /**
   * Shows a spinner while an action runs: the button keeps its name and its place in the tab
   * order, takes no press, and says through the page's live region that it is loading.
   */
  loading?: boolean;
  /** Square padding, for a button that holds only an icon (give it `aria-label`). */
  iconOnly?: boolean;
  /** @remarks Visual treatment of the button: solid, outline, ghost, soft or link. */
  variant?: "solid" | "outline" | "ghost" | "soft" | "link";
  /** @remarks Semantic color of the button, such as primary or destructive. */
  color?: "primary" | "destructive" | "success" | "warning";
  /** @remarks Expands the button to the width of its container. */
  fullWidth?: boolean;
  /** The content of its startIcon slot. */
  startIcon?: Snippet;
  /** The content. */
  children?: Snippet;
  /** The content of its endIcon slot. */
  endIcon?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
