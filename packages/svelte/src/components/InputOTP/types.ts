// Generated from packages/core/src/blueprint/components/input-otp.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 70ebbdaa6195190b
import type { OtpPattern } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface InputOTPProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "length"
    | "value"
    | "defaultValue"
    | "pattern"
    | "groups"
    | "disabled"
    | "onComplete"
    | "name"
    | "required"
    | "form"
    | "onValueChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** How many slots there are. */
  length?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  pattern?: OtpPattern;
  /** Sizes of the visual groups the slots fall into, as `[3, 3]`. */
  groups?: readonly number[];
  disabled?: boolean;
  /** Called with the whole value when an entry fills every slot. */
  onComplete?: (value: string) => void;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
}
