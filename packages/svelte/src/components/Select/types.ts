import type { Snippet } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

export interface SelectProps {
  /** The select's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The value chosen at first, when the select holds its own state. */
  defaultValue?: string;
  /** The chosen value, when the owner holds it: `bind:value`. */
  value?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The name the value is submitted under with a native form. */
  name?: string;
  /** The ID of the form the value is submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  children?: Snippet;
}

export interface SelectTriggerProps extends HTMLButtonAttributes {}

export interface SelectValueProps {
  /** Shown while no value is chosen. @default "Select..." */
  placeholder?: string;
}

export interface SelectContentProps extends HTMLAttributes<HTMLDivElement> {}

export interface SelectItemProps extends HTMLAttributes<HTMLDivElement> {
  /** What the select's value is once this option is chosen. */
  value: string;
  /** What the trigger shows once it is chosen, when not the option's own text. */
  label?: string;
  /** An option that cannot be chosen: the arrows pass over it and a click does nothing. */
  disabled?: boolean;
}
