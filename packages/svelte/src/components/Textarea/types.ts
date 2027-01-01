// Generated from packages/core/src/blueprint/components/textarea.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 0a8b2231e2ac7203
import type { SvelteHTMLElements } from "svelte/elements";

export interface TextareaProps
  extends Omit<
    SvelteHTMLElements["textarea"],
    | "children"
    | "value"
    | "defaultValue"
    | "maxLength"
    | "autosize"
    | "minRows"
    | "maxRows"
    | "id"
    | "invalid"
    | "disabled"
    | "showCount"
    | "size"
    | "variant"
    | "onValueChange"
    | "onEnter"
    | "onEscape"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  maxLength?: number;
  /** The textarea grows with its content, between `minRows` and `maxRows`. */
  autosize?: boolean;
  minRows?: number;
  maxRows?: number;
  /** The textarea's own ID, when its owner gave one. */
  id?: string;
  /** The owner's verdict on whether the textarea is invalid; without one, the field's. */
  invalid?: boolean;
  /** The owner's say on whether the textarea is disabled; without one, the field's. */
  disabled?: boolean;
  /** Shows a character count: the length against `maxLength`, when given. */
  showCount?: boolean;
  /** @remarks Padding and typography scale of the textarea. */
  size?: "sm" | "md" | "lg";
  /**
   * @remarks `field` has a frame of its own. `bare` is the text alone, for a panel that is all
   * about it.
   */
  variant?: "field" | "bare";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  onEnter?: (value: string) => void;
  onEscape?: (value: string) => void;
}
