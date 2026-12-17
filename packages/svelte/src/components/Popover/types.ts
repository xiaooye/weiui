import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { DialogButtonProps } from "../Dialog/types.ts";

export interface PopoverProps {
  /** The popover's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Open at first, when the popover holds its own state. */
  defaultOpen?: boolean;
  /** Whether it is open, when the owner holds the state: `bind:open`. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Whether focus is kept inside the open content. @default false */
  modal?: boolean;
  /** Whether it stays open while something it is not in scrolls. @default false */
  stickyOnScroll?: boolean;
  children?: Snippet;
}

export interface PopoverTriggerProps extends DialogButtonProps {}
export interface PopoverCloseProps extends DialogButtonProps {}

/** The content is a dialog: name it with `aria-label` or `aria-labelledby`. */
export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {}
