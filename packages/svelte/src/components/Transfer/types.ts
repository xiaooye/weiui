// Generated from packages/core/src/blueprint/components/transfer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 394c6b51a33c1731
import type { CollectionItem, ListboxFilter, TransferChangeDetails } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface TransferProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "sourceItems"
    | "targetItems"
    | "targetValues"
    | "defaultTargetValues"
    | "filter"
    | "sourceTitle"
    | "targetTitle"
    | "name"
    | "form"
    | "required"
    | "searchable"
    | "searchPlaceholder"
    | "onTargetValuesChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * Every item, on either side. An item is on the target side while its value is a target value.
   */
  sourceItems: readonly CollectionItem[];
  /**
   * Items that may be on the target side without being among `sourceItems`. While the transfer
   * holds its own target values and is given no `defaultTargetValues`, they start on the target
   * side.
   */
  targetItems?: readonly CollectionItem[];
  /**
   * The owner's targetValues, while it holds one: shown as given, and changes are only reported.
   * `bind:targetValues`.
   */
  targetValues?: readonly string[];
  /** The target values at first, while the transfer holds its own. */
  defaultTargetValues?: readonly string[];
  /** Whether an item is among those a list's search asks for, read each time it is needed. */
  filter?: ListboxFilter<CollectionItem>;
  /** The source list's heading, which also names its select-all box and search. */
  sourceTitle?: string;
  /** The target list's heading. */
  targetTitle?: string;
  /** The name each value is submitted under with a form: a hidden input carries each. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it is in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** Shows a search field above each list that narrows it by its items' labels. */
  searchable?: boolean;
  /** What each empty search field reads. Default: the strings table's. */
  searchPlaceholder?: string;
  /** Called with the targetValues an interaction asks for. */
  onTargetValuesChange?: (
    targetValues: readonly string[],
    details: TransferChangeDetails<CollectionItem>,
  ) => void;
}
