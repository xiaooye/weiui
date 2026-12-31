// Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated e9dd6886e237ff1f
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface DialogProps {
  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it.
   */
  modal?: boolean;
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet<[{ open: boolean; close: () => void }]>;
}

export interface DialogTriggerProps
  extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface DialogContentProps
  extends Omit<
    SvelteHTMLElements["dialog"],
    | "children"
    | "padding"
    | "tone"
    | "keepDock"
    | "swipeable"
    | "onInteractOutside"
    | "onEscapeKeyDown"
    | "size"
    | "placement"
    | "to"
    | "inline"
    | "child"
  > {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** `dark` has what it holds in the dark theme, whatever the page's: a film. */
  tone?: "dark";
  /**
   * With `size="screen"`, leaves the AppShellDock of the page in reach, over it: a film, and the
   * player under it.
   */
  keepDock?: boolean;
  /**
   * With `size="screen"`, whether a finger that pulls it down closes it. Off for what is swiped
   * up and down itself.
   */
  swipeable?: boolean;
  /**
   * Called when a press lands outside the dialog content. Call `event.preventDefault()` to keep
   * it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Called when Escape is pressed, or the browser asks for the dialog to close (Android's back).
   * Call `event.preventDefault()` to keep it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /**
   * @remarks Size of the dialog panel. `screen` is no panel: it covers the window, edge to edge,
   * and keeps what it holds clear of the safe areas. A ScrollArea in it has the height the rest
   * leaves, and a Stack that is last in it reaches the end of the window.
   */
  size?: "sm" | "md" | "lg" | "full" | "screen";
  /**
   * @remarks Where the panel stands: in the middle of the window, or at its `top`, where it grows
   * downwards as it comes to hold more (a search).
   */
  placement?: "center" | "top";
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

/**
 * The layer that dims the page behind a modal dialog. The content renders one itself where the
 * browser has no top layer (where it has one, `::backdrop` dims the page).
 */
export interface DialogOverlayProps extends Omit<SvelteHTMLElements["div"], "children"> {}

export interface DialogTitleProps extends Omit<SvelteHTMLElements["h2"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface DialogDescriptionProps
  extends Omit<SvelteHTMLElements["p"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface DialogCloseProps extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
