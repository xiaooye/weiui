// Generated from packages/core/src/blueprint/components/radio-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 6b0595105a9be33b
import type { RadioGroupOrientation } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface RadioGroupProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "name"
    | "value"
    | "defaultValue"
    | "orientation"
    | "disabled"
    | "required"
    | "invalid"
    | "size"
    | "onValueChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The `name` every radio shares, for forms. The group's ID when absent. */
  name?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /** How the items are laid out. */
  orientation?: RadioGroupOrientation;
  /** Disables every item that does not set its own `disabled`. */
  disabled?: boolean;
  /** Marks the group required (`aria-required` on the radiogroup). */
  required?: boolean;
  /** Marks the group invalid (`aria-invalid` on the radiogroup, `data-invalid` on the items). */
  invalid?: boolean;
  /** @remarks Size of the radio indicators in the group. */
  size?: "sm" | "md" | "lg";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The content. */
  children?: Snippet<[{ value: string }]>;
}

export interface RadioGroupItemProps
  extends Omit<
    SvelteHTMLElements["input"],
    "children" | "value" | "label" | "wrap" | "description" | "disabled"
  > {
  /** The value the group takes when it is chosen. */
  value: string;
  /** The visible label; the default slot can stand in for it. */
  label?: string;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /**
   * Text under the label that describes the radio; the `description` slot can stand in for it. A
   * snippet can stand in for the text.
   */
  description?: string | Snippet;
  /** Out of reach. While absent, the radio follows the group. */
  disabled?: boolean;
  /** The content. */
  children?: Snippet;
}
