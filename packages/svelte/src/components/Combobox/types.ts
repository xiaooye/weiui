import type { HTMLAttributes, HTMLInputAttributes } from "svelte/elements";

export interface ComboboxProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  /** The value chosen at first, when the combobox holds its own state. */
  defaultValue?: string;
  /** The chosen value, when the owner holds it: `bind:value`. */
  value?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The text in the field at first, when the combobox holds its own state. */
  defaultInputValue?: string;
  /** The text in the field, when the owner holds it: `bind:inputValue`, to filter the options. */
  inputValue?: string;
  /** Called with the text an interaction puts in the field. */
  onInputValueChange?: (value: string) => void;
  /** Called with the open state of the list an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The name the value is submitted under with a native form. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
}

export interface ComboboxInputProps extends Omit<HTMLInputAttributes, "value" | "type"> {}

export interface ComboboxContentProps extends HTMLAttributes<HTMLDivElement> {}

export interface ComboboxItemProps extends HTMLAttributes<HTMLDivElement> {
  /** What the combobox's value is once this option is chosen. */
  value: string;
  /** The text choosing it puts in the field, when not the option's own text. */
  label?: string;
  /** An option that cannot be chosen: the arrows pass over it and a click does nothing. */
  disabled?: boolean;
}

export interface ComboboxEmptyProps extends HTMLAttributes<HTMLDivElement> {}
