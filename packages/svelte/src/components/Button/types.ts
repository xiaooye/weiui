// Generated from packages/core/src/blueprint/components/button.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 37351d3b3eef59f7
import type { ButtonAt } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ButtonProps
  extends Omit<
    SvelteHTMLElements["button"],
    | "children"
    | "lines"
    | "size"
    | "at"
    | "disabled"
    | "dim"
    | "loading"
    | "iconOnly"
    | "dot"
    | "variant"
    | "color"
    | "shape"
    | "fullWidth"
    | "startIcon"
    | "endIcon"
    | "child"
  > {
  /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
  lines?: 1;
  /**
   * Its size. Default: its ButtonGroup's, else `md`. `xs` is drawn 32 pixels tall and takes a
   * press over the full target.
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `size`.
   */
  at?: ButtonAt;
  /** Out of reach: no press, and not in the tab order. */
  disabled?: boolean;
  /**
   * Not possible for now, yet pressed and focused as ever: it is drawn faintly and says
   * `aria-disabled`, and its press can tell why.
   */
  dim?: boolean;
  /**
   * Shows a spinner while an action runs: the button keeps its name and its place in the tab
   * order, takes no press, and says through the page's live region that it is loading.
   */
  loading?: boolean;
  /** Square padding, for a button that holds only an icon (give it `aria-label`). */
  iconOnly?: boolean;
  /** Whether its icon has a dot: something is new. Say so in its `aria-label` as well. */
  dot?: boolean;
  /**
   * @remarks Visual treatment of the button: solid, outline, ghost, soft or link, or `overlay`
   * (white on a dark ground, for a button over a picture, whatever its color).
   */
  variant?: "solid" | "outline" | "ghost" | "soft" | "link" | "overlay";
  /**
   * @remarks Semantic color of the button, such as primary or destructive. `neutral` is the
   * text's own.
   */
  color?: "primary" | "neutral" | "destructive" | "success" | "warning";
  /**
   * @remarks `box` has the theme's corners. `round` is a pill, or a circle with `iconOnly`: 44,
   * 64 and 68 pixels as `lg`, `xl` and `2xl`.
   */
  shape?: "box" | "round";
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
