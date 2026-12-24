// Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 19c2ae3a3147467e
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface PopoverProps {
  /** Whether the popover is modal: the runtime traps focus in its content while it is open. */
  modal?: boolean;
  /**
   * Whether the popover stays open while something it is not in scrolls. Off by default: such a
   * scroll moves the trigger, so the content would float in a stale place, and closes it instead.
   * For an owner that keeps the anchor in sync itself.
   */
  stickyOnScroll?: boolean;
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  side?: "top" | "bottom" | "start" | "end" | "left" | "right";
  /** Where it lines up along that side. */
  align?: "start" | "center" | "end";
  /** The gap between the trigger and it, in pixels. */
  offset?: number;
  /** How close to the viewport's edges it may come where it is placed by measuring, in pixels. */
  collisionPadding?: number;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet<[{ open: boolean; close: () => void }]>;
}

export interface PopoverTriggerProps
  extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`. */
export interface PopoverContentProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "onInteractOutside"
    | "onEscapeKeyDown"
    | "onOpenAutoFocus"
    | "onCloseAutoFocus"
    | "child"
  > {
  /**
   * Called when a press lands outside the content. Call `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Called when Escape is pressed, or the browser asks for it to close (Android's back). Call
   * `event.preventDefault()` to keep it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /**
   * Called as focus moves into the content on open. Call `event.preventDefault()` to keep focus
   * where it is.
   */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called as focus returns on close. Call `event.preventDefault()` to leave focus alone. */
  onCloseAutoFocus?: (event: Event) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface PopoverCloseProps
  extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export interface PopoverArrowProps extends Omit<SvelteHTMLElements["span"], "children" | "size"> {
  /** Its size, in pixels. */
  size?: number;
}
