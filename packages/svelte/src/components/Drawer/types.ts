// Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b6881f613b2c0fdf
import type {
  DrawerAnchor,
  DrawerDragFrom,
  DrawerPlace,
  DrawerSide,
  DrawerSnap,
  RoomSize,
} from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface DrawerProps {
  side?: DrawerSide;
  /**
   * Where it stands instead while the window is wide: `"end"`, a sheet along the side, or
   * `"center"`, a dialog. It is the same drawer: what it holds, its focus and where it is
   * scrolled to stay as the window is made wider or narrower.
   */
  wide?: DrawerPlace;
  /** What it stands by with `wide="anchor"`, whatever opened it. */
  anchor?: DrawerAnchor | null;
  /** The side of it a drawer that stands by something is on. */
  anchorSide?: "top" | "bottom" | "start" | "end";
  /** Where it lines up along that side. */
  anchorAlign?: "start" | "center" | "end";
  /**
   * Whether Escape, and the phone's own way back, take a drawer that has a way back (`onBack`)
   * one step back rather than close it.
   */
  backOnDismiss?: boolean;
  /**
   * Whether something in it would be lost, what was typed: a press outside, a swipe, its handle,
   * Escape and the phone's way back then leave it open and tell `onDismissBlocked`. Its close
   * button and its owner close it as ever.
   */
  dirty?: boolean | (() => boolean);
  /** From which width of the window on it is wide. */
  wideFrom?: RoomSize;
  /**
   * The heights a bottom drawer stops at, each a share of the page's (`0.65`), or `"full"`: up to
   * a strip at the top of the page. It opens at the first.
   */
  snapPoints?: readonly DrawerSnap[];
  /**
   * The owner's snap, while it holds one: shown as given, and changes are only reported.
   * `bind:snap`.
   */
  snap?: DrawerSnap;
  /**
   * What a finger pulls it by: `"handle"`, a bottom drawer's handle and the bar of its title
   * alone; `"anywhere"`, whatever in it does not scroll that way as well.
   */
  dragFrom?: DrawerDragFrom;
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
  /** Called with the snap an interaction asks for. */
  onSnapChange?: (snap: DrawerSnap) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  onDismissBlocked?: () => void;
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

/**
 * The drawer itself: name it with its `title`, or with `aria-label` or `aria-labelledby`. Its
 * `back` event is that of the button at the start of its bar, which is there where someone
 * listens: for a drawer that shows a next step in place of what it held.
 */
export interface DrawerContentProps
  extends Omit<
    SvelteHTMLElements["dialog"],
    | "children"
    | "title"
    | "titleLines"
    | "discard"
    | "step"
    | "onInteractOutside"
    | "onEscapeKeyDown"
    | "size"
    | "to"
    | "inline"
    | "onBack"
    | "child"
  > {
  /** What it is about: it names the drawer, and shows in a bar at its top. */
  title?: string;
  /** The most lines its `title` takes, the rest cut with an ellipsis. Default: 1. */
  titleLines?: number;
  /**
   * Takes what it holds off the page once it has closed, so that nothing in it goes on. Default:
   * it stays, with its state, for the next time.
   */
  discard?: boolean;
  /**
   * Which step of several it shows, any text: as it changes, a step seen before is scrolled to
   * where it was and a new one to its top, and the focus stays in the drawer. Take one back with
   * its `back` event.
   */
  step?: string;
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
   * @remarks How wide it is where it does not cover the window: 13.5, 20, 24 and 32rem at a side
   * or by its trigger, 20, 24, 32 and 48rem in the middle.
   */
  size?: "xs" | "sm" | "md" | "lg";
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for
   * it. In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  onBack?: () => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * The grip at the top of a bottom drawer, wherever in it it is written: a finger pulls the drawer
 * by it, and a press takes it to its next height, or closes one that has a single height.
 */
export interface DrawerHandleProps extends Omit<SvelteHTMLElements["button"], "children"> {}

/**
 * The part of a bottom drawer that scrolls: only from its top does a finger pull the drawer down.
 */
export interface DrawerBodyProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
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
