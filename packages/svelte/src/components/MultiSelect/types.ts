// Generated from packages/core/src/blueprint/components/multi-select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 8da5eb221595aff9
import type { MultiSelectOption } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface MultiSelectProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "label"
    | "value"
    | "defaultValue"
    | "max"
    | "creatable"
    | "onCreate"
    | "disabled"
    | "loading"
    | "loop"
    | "grouped"
    | "options"
    | "name"
    | "form"
    | "required"
    | "placeholder"
    | "selectAll"
    | "onInteractOutside"
    | "onValueChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The control's label: the search field is named by it ("Search Frameworks"). */
  label?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: readonly string[];
  /** The value at first, while it holds its own state. */
  defaultValue?: readonly string[];
  /** How many values may be chosen at most. */
  max?: number;
  /** Search text that matches no item can be offered for creating, through `onCreate`. */
  creatable?: boolean;
  /** Called with the trimmed search text to create. */
  onCreate?: (value: string) => void;
  /** Disables the whole control: the trigger, the chosen values' remove buttons, every key. */
  disabled?: boolean;
  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  loading?: boolean;
  /** Whether the arrow keys wrap from the last item to the first and back. */
  loop?: boolean;
  /**
   * Lists the items group by group (each item's `group`, see `MultiSelectOption`), the groups in
   * the order they first appear, each under its heading (`getGroups`); the keys walk them in that
   * order.
   */
  grouped?: boolean;
  /** The options to choose from; with `grouped`, each listed under its `group`'s heading. */
  options: readonly MultiSelectOption[];
  /** The name each value is submitted under with a form: a hidden input carries each. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it is in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** What the combobox reads while nothing is chosen. Default: the strings table's. */
  placeholder?: string;
  /** Offers a first option that chooses every enabled option, or none once all are chosen. */
  selectAll?: boolean;
  /**
   * Called when a press lands outside the list and the multi-select control. Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: readonly string[]) => void;
}

/**
 * The open list, which the multi-select renders itself: its search field, then the listbox of
 * options.
 */
export interface MultiSelectListProps extends Omit<SvelteHTMLElements["div"], "children"> {}
