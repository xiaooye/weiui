// Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c44655baefa903c8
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
    | "disabled"
    | "orientation"
    | "label"
    | "name"
    | "form"
    | "required"
    | "size"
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
  /** @remarks Size of the toggle buttons in the group. */
  size?: "sm" | "md" | "lg";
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
