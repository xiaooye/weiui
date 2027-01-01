// Generated from packages/core/src/blueprint/components/input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a1a46906e514f74e
import type { InputPurpose } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface InputProps
  extends Omit<
    SvelteHTMLElements["input"],
    | "children"
    | "type"
    | "purpose"
    | "value"
    | "defaultValue"
    | "maxLength"
    | "clearable"
    | "showCount"
    | "revealable"
    | "id"
    | "invalid"
    | "disabled"
    | "readOnly"
    | "size"
    | "variant"
    | "onValueChange"
    | "onEnter"
    | "onEscape"
    | "startAddon"
    | "prefix"
    | "suffix"
    | "endAddon"
  > {
  /** The input's type. */
  type?: string;
  /**
   * What the input is for, which sets its keyboard, Enter key and autofill defaults
   * (`INPUT_PURPOSES`): `"new-password"` for a password being chosen, `"one-time-code"`,
   * `"numeric"`…
   */
  purpose?: InputPurpose;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  maxLength?: number;
  /** Shows a clear button while the input has content. */
  clearable?: boolean;
  /** Shows a character count. */
  showCount?: boolean;
  /** A password input may show its text. */
  revealable?: boolean;
  /** The input's own ID, when its owner gave one. */
  id?: string;
  /** The owner's verdict on whether the input is invalid; without one, the field's. */
  invalid?: boolean;
  /** The owner's say on whether the input is disabled; without one, the field's. */
  disabled?: boolean;
  readOnly?: boolean;
  /** @remarks Height, padding and typography scale of the input. */
  size?: "sm" | "md" | "lg";
  /**
   * @remarks `bare` has no frame and no ground: the one field of a panel that is all about it. It
   * has no focus ring either: the panel around it is what shows that one is in it, as a dialog
   * that opens with it does.
   */
  variant?: "field" | "bare";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  onEnter?: (value: string) => void;
  onEscape?: (value: string) => void;
  /** The content of its startAddon slot. */
  startAddon?: Snippet;
  /** The content of its prefix slot. */
  prefix?: Snippet;
  /** The content of its suffix slot. */
  suffix?: Snippet;
  /** The content of its endAddon slot. */
  endAddon?: Snippet;
}
