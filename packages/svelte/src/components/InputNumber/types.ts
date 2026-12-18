// Generated from packages/core/src/blueprint/components/input-number.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 277e48d2de8c860b
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface InputNumberProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "min"
    | "max"
    | "step"
    | "value"
    | "defaultValue"
    | "disabled"
    | "formatOptions"
    | "formatValueText"
    | "name"
    | "required"
    | "form"
    | "locale"
    | "onValueChange"
    | "prefix"
    | "suffix"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** No bound below while it gives none. */
  min?: number;
  /** No bound above while it gives none. */
  max?: number;
  /** How far the arrow keys and the triggers move the number. */
  step?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: number;
  /** The number at first, when the control holds it itself. */
  defaultValue?: number;
  disabled?: boolean;
  /** How the number is formatted: `Intl.NumberFormat`'s options. None shows the plain number. */
  formatOptions?: Intl.NumberFormatOptions;
  /** The words for a number, for `aria-valuetext`; none uses the formatted number, if formatted. */
  formatValueText?: (value: number) => string;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** The locale it writes numbers in (BCP 47). Default: its provider's. */
  locale?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: number) => void;
  /** The content of its prefix slot. */
  prefix?: Snippet;
  /** The content of its suffix slot. */
  suffix?: Snippet;
}
