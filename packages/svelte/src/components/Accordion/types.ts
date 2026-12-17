import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

export interface AccordionProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  /** Expansion mode: one item open at a time, or several. @default "single" */
  type?: "single" | "multiple";
  /** The open items at first, when the accordion holds its own state. */
  defaultValue?: string[];
  /** The open items, when the owner holds them: `bind:value`. */
  value?: string[];
  /** Called with the open items an interaction asks for. */
  onValueChange?: (value: string[]) => void;
}

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  /** What the accordion's value holds while this item is open. */
  value: string;
  /** An item that cannot be toggled: the arrow keys pass over its header. */
  disabled?: boolean;
}

export interface AccordionTriggerProps extends HTMLButtonAttributes {
  /** The level of the heading the button sits in. @default 3 */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface AccordionContentProps extends HTMLAttributes<HTMLDivElement> {}
