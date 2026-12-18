// Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a8b81942e0250c51
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface TooltipProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * Milliseconds between the ask to open (hover, focus) and the opening. While it is nothing, the
   * group's (`group.openDelay()`), else none.
   */
  openDelay?: number;
  /**
   * Milliseconds between the ask to close (leave, blur) and the closing: the time a pointer has
   * to cross from the trigger onto the tooltip, which stays while it is hovered (WCAG 1.4.13).
   */
  closeDelay?: number;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** Whether it starts open, while no owner holds its state. */
  defaultOpen?: boolean;
  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  side?: "top" | "bottom" | "start" | "end" | "left" | "right";
  /** Where it lines up along that side. */
  align?: "start" | "center" | "end";
  /** The gap between the trigger and it, in pixels. */
  offset?: number;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet<[{ open: boolean }]>;
}

/**
 * The element the tooltip describes: the consumer's own single child (a button, a link), which
 * takes the trigger's props.
 */
export interface TooltipTriggerProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /** The consumer's own element, given the part's props to spread on it. */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface TooltipContentProps
  extends Omit<SvelteHTMLElements["span"], "children" | "to" | "inline" | "child"> {
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for
   * it. In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export interface TooltipArrowProps extends Omit<SvelteHTMLElements["span"], "children" | "size"> {
  /** Its size, in pixels. */
  size?: number;
}
