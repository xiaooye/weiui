import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

/** What every visual component takes: its look, through `@weiui/css`, and its element's attributes. */
export interface VisualOptions {
  /** A modifier of `@weiui/css` (`solid`, `outline`…), also written as `data-variant`. */
  variant?: string;
  /** A size modifier of `@weiui/css` (`sm`, `lg`…), also written as `data-size`. */
  size?: string;
}

export interface VisualProps extends VisualOptions, HTMLAttributes<HTMLElement> {}

export interface ButtonProps extends VisualOptions, HTMLButtonAttributes {}
