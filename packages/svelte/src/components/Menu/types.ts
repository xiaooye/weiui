// Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c72779cd913f2d81
import type { MenuAction } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface MenuProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * How many rows a list of `actions` shows at most: of a longer one the last row is a step that
   * holds the rest. Those that delete something stand last then.
   */
  moreAfter?: number;
  /** What it offers, as data, in place of items written in it. */
  actions?: readonly MenuAction<string>[];
  /** The step it is at, for an owner that holds it: the ids gone into, outermost first. */
  step?: readonly string[];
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
  onAction?: (action: MenuAction) => void;
  onStepChange?: (step: readonly string[]) => void;
  /** The content. */
  children?: Snippet<[{ open: boolean }]>;
}

export interface MenuTriggerProps extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * Opens the menu where it is asked for: a right click, a long press (520 ms), the context menu
 * key or Shift+F10. A text field in it keeps the browser's own menu. Keep a visible MenuTrigger
 * beside it: not everyone can hold a finger down, or knows to.
 */
export interface MenuContextTriggerProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface MenuContentProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "narrow" | "title" | "wholeTitle" | "onInteractOutside" | "to" | "inline" | "child"
  > {
  /**
   * What it is on a phone (up to 40rem wide, or a touch screen up to 37.5rem high): a popover
   * beside its trigger, or a sheet on the bottom edge that a finger can pull down.
   */
  narrow?: "popover" | "sheet";
  /**
   * What it is about, the entry it belongs to: it names the menu, and shows at the top of the
   * sheet.
   */
  title?: string;
  /**
   * Shows its `title` whole, on several lines, and beside its trigger as well: for a name one
   * line cannot hold.
   */
  wholeTitle?: boolean;
  /**
   * Called when a press lands outside the menu content, its trigger's included. Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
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

export interface MenuItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "disabled"
    | "dim"
    | "description"
    | "closeOnSelect"
    | "shortcut"
    | "color"
    | "onSelect"
    | "icon"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * Not possible for now, yet reached and chosen as ever: it is drawn faintly and says
   * `aria-disabled`, and choosing it can tell why.
   */
  dim?: boolean;
  /** A line of fainter text under its label. */
  description?: string;
  /**
   * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
   * next step in the same menu.
   */
  closeOnSelect?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text
   * as it is.
   */
  shortcut?: string;
  /** @remarks What choosing it does: `destructive` for what deletes. */
  color?: "default" | "destructive";
  onSelect?: () => void;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
}

export interface MenuCheckboxItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "disabled"
    | "closeOnSelect"
    | "shortcut"
    | "checked"
    | "defaultChecked"
    | "onCheckedChange"
    | "onSelect"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
   * next step in the same menu.
   */
  closeOnSelect?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text
   * as it is.
   */
  shortcut?: string;
  /** Whether it is checked. `bind:checked`. */
  checked?: boolean;
  /** The checked at first, while it holds its own state. */
  defaultChecked?: boolean;
  /** Called with the checked an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  onSelect?: () => void;
  /** The content. */
  children?: Snippet;
}

/** One choice of several: checked while it is the one chosen. */
export interface MenuRadioItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "disabled" | "shortcut" | "value" | "checked" | "closeOnSelect" | "onSelect"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text
   * as it is.
   */
  shortcut?: string;
  /** The value it stands for. */
  value: string;
  /** Whether it is the one chosen. */
  checked?: boolean;
  /**
   * Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a
   * next step in the same menu.
   */
  closeOnSelect?: boolean;
  onSelect?: (value: string) => void;
  /** The content. */
  children?: Snippet;
}

/** A group of items, labelled by the MenuLabel inside it. */
export interface MenuGroupProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it
 * names the group.
 */
export interface MenuLabelProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface MenuSeparatorProps extends Omit<SvelteHTMLElements["div"], "children"> {}
