// Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 040f0b6e301339b8
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface MenuProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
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

export interface MenuTriggerProps extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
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
    "children" | "onInteractOutside" | "to" | "inline" | "child"
  > {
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
  extends Omit<SvelteHTMLElements["div"], "children" | "disabled" | "shortcut" | "onSelect"> {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
  /**
   * A keyboard shortcut hint at the end of the item: `"mod+k"` shows as ⌘K or Ctrl+K, other text
   * as it is.
   */
  shortcut?: string;
  onSelect?: () => void;
  /** The content. */
  children?: Snippet;
}

export interface MenuCheckboxItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "disabled"
    | "shortcut"
    | "checked"
    | "defaultChecked"
    | "onCheckedChange"
    | "onSelect"
  > {
  /** Out of reach: the arrows pass over it, and it cannot be chosen. */
  disabled?: boolean;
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
    "children" | "disabled" | "shortcut" | "value" | "checked" | "onSelect"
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
