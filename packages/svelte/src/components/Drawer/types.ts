// Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated db97a02ac6e7b0ad
import type { DrawerSide } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface DrawerProps {
  side?: DrawerSide;
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it.
   */
  modal?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet<[{ open: boolean; close: () => void }]>;
}

export interface DrawerTriggerProps
  extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** The drawer itself: name it with `aria-label` or `aria-labelledby`. */
export interface DrawerContentProps
  extends Omit<
    SvelteHTMLElements["dialog"],
    "children" | "onInteractOutside" | "onEscapeKeyDown" | "to" | "inline" | "child"
  > {
  /**
   * Called when a press lands outside the drawer content. Call `event.preventDefault()` to keep
   * it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Called when Escape is pressed, or the browser asks for the drawer to close (Android's back).
   * Call `event.preventDefault()` to keep it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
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

export interface DrawerHeaderProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface DrawerFooterProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface DrawerCloseProps extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
