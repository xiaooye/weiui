// Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 00c2ec91457589fe
import type { ToggleGroupOrientation, ToggleGroupType, ToggleGroupValue } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ToggleGroupProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "type"
    | "value"
    | "defaultValue"
    | "deselectable"
    | "disabled"
    | "orientation"
    | "label"
    | "name"
    | "form"
    | "required"
    | "variant"
    | "size"
    | "fullWidth"
    | "onValueChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** How many items may be pressed at once. */
  type?: ToggleGroupType;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: ToggleGroupValue;
  /** The value at first: one value or a list, either mode. */
  defaultValue?: ToggleGroupValue;
  /**
   * Whether the last pressed item can be let go of. When not, one stays pressed once one is:
   * pressing it again changes nothing. (`required` is another matter: its form's check.)
   */
  deselectable?: boolean;
  /** Disables every item, and every toggle. */
  disabled?: boolean;
  /** Which arrow keys walk the items. */
  orientation?: ToggleGroupOrientation;
  /** The group's accessible name. */
  label?: string;
  /** The name each value is submitted under with a form: a hidden input carries each. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it is in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /**
   * @remarks `segmented`: buttons in a tray, a pressed one raised. `plain`: buttons on their own,
   * a pressed one lightly tinted.
   */
  variant?: "segmented" | "plain";
  /** @remarks Size of the toggle buttons in the group. */
  size?: "sm" | "md" | "lg";
  /** @remarks All of the width it is given, which the buttons share. */
  fullWidth?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: ToggleGroupValue) => void;
  /** The content. */
  children?: Snippet<[{ value: ToggleGroupValue }]>;
}

export interface ToggleGroupItemProps
  extends Omit<SvelteHTMLElements["button"], "children" | "value" | "disabled" | "child"> {
  /** The value it stands for in the group. */
  value: string;
  /** Out of reach, whatever the group says. */
  disabled?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
