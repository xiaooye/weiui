// Generated from packages/core/src/blueprint/components/time-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f79b61ef5dce29a1
import type { SvelteHTMLElements } from "svelte/elements";

/** A time of day, typed into a field or chosen from a list of hours and one of minutes. */
export interface TimePickerProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "value"
    | "defaultValue"
    | "min"
    | "max"
    | "step"
    | "clearable"
    | "disabled"
    | "readOnly"
    | "placeholder"
    | "label"
    | "required"
    | "name"
    | "form"
    | "locale"
    | "onValueChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string | null;
  /** The chosen time at first (`HH:mm`, 24 hours), when the picker holds it itself. */
  defaultValue?: string | null;
  /**
   * The earliest time that can be chosen, `HH:mm`. Later than `max`, the span goes over midnight.
   */
  min?: string;
  /** The latest time that can be chosen, `HH:mm`. */
  max?: string;
  step?: number;
  /** Offers a button that clears the time. */
  clearable?: boolean;
  disabled?: boolean;
  /** The time can be read and submitted, not changed. */
  readOnly?: boolean;
  /** What the field reads with no time. */
  placeholder?: string;
  /** Names the field. Without it, the `aria-label` written on the picker. */
  label?: string;
  /** The form is invalid while no time is chosen. */
  required?: boolean;
  /** The name the time is submitted under with a form, as `HH:mm`. */
  name?: string;
  /** The ID of the form the time is submitted with, when not the one it is in. */
  form?: string;
  /** The BCP 47 locale it writes a time in, with 12 hours or 24. Default: the provider's. */
  locale?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string | null) => void;
}

/** The popup, which the time picker renders itself while open: its two lists. */
export interface TimePickerContentProps extends Omit<SvelteHTMLElements["div"], "children"> {}
