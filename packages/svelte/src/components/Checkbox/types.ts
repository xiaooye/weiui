import type { Snippet } from "svelte";
import type { HTMLInputAttributes } from "svelte/elements";

/** What a checkbox and a switch share: Core's choice, over a native checkbox input. */
export interface ChoiceProps
  extends Omit<HTMLInputAttributes, "type" | "size" | "checked" | "defaultChecked" | "children"> {
  /** Whether it is checked, when the owner holds the state: `bind:checked`. */
  checked?: boolean;
  /** Whether it is checked at first, when it holds its own state. */
  defaultChecked?: boolean;
  /** Called with the checked state an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  /** The visible label, as text. */
  label?: string;
  /** The visible label, as markup: takes the place of `label`. */
  children?: Snippet;
  /** Marks the input invalid. @default false */
  invalid?: boolean;
  /** Visual size. @default "md" */
  size?: "sm" | "md" | "lg";
}

export interface CheckboxProps extends ChoiceProps {
  /**
   * The mixed state, held by the owner (`bind:indeterminate`): a click asks for "checked", and
   * clears it.
   */
  indeterminate?: boolean;
  /** Token-driven color of the checked box. @default "primary" */
  color?: "primary" | "success" | "warning" | "destructive";
  /** Helper text under the label, wired to `aria-describedby`. */
  description?: string;
  /** When truthy, marks the input invalid; a string is shown, wired to `aria-describedby`. */
  error?: boolean | string;
}
