import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { DialogButtonProps } from "../Dialog/types.ts";

export interface MenuProps {
  /** The menu's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  children?: Snippet;
}

export interface MenuTriggerProps extends DialogButtonProps {}

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement> {}

export interface MenuItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "onselect"> {
  /** Called when the item is chosen, by a click, Enter or Space. */
  onSelect?: () => void;
  /** An item that cannot be chosen: the arrow keys pass over it. */
  disabled?: boolean;
  /** A keyboard shortcut hint, shown at the end of the item. */
  shortcut?: string;
}

export interface MenuCheckboxItemProps extends MenuItemProps {
  /** Whether the item is checked, when the owner holds the state: `bind:checked`. */
  checked?: boolean;
  /** Called with the checked state choosing the item asks for. */
  onCheckedChange?: (checked: boolean) => void;
}

export interface MenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {}
