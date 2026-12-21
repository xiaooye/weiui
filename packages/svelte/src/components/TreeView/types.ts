// Generated from packages/core/src/blueprint/components/tree-view.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 914b0c3bebd88578
import type { TreeNode, TreeViewSelectionMode } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface TreeViewProps
  extends Omit<
    SvelteHTMLElements["ul"],
    | "children"
    | "id"
    | "nodes"
    | "expanded"
    | "defaultExpanded"
    | "selectionMode"
    | "selected"
    | "selectedIds"
    | "defaultSelectedIds"
    | "checkboxes"
    | "loadChildren"
    | "label"
    | "onExpandedChange"
    | "onSelectedChange"
    | "onSelectedIdsChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The tree's top-level nodes. */
  nodes: readonly TreeNode<string>[];
  /**
   * The owner's expanded, while it holds one: shown as given, and changes are only reported.
   * `bind:expanded`.
   */
  expanded?: readonly string[];
  /** The branches open at first, when the tree holds that itself. */
  defaultExpanded?: readonly string[];
  selectionMode?: TreeViewSelectionMode;
  /**
   * The owner's selected, while it holds one: shown as given, and changes are only reported.
   * `bind:selected`.
   */
  selected?: string;
  /**
   * The owner's selectedIds, while it holds one: shown as given, and changes are only reported.
   * `bind:selectedIds`.
   */
  selectedIds?: readonly string[];
  /** The nodes chosen at first in a multiple selection, when the tree holds them itself. */
  defaultSelectedIds?: readonly string[];
  /** Each node carries a checkbox; choosing a node checks it and everything below it. */
  checkboxes?: boolean;
  /**
   * Brings the children of a branch marked `hasChildren` that has none yet, when it opens.
   * Returning nothing loads nothing.
   */
  loadChildren?: (node: TreeNode<string>) => Promise<readonly TreeNode<string>[]>;
  /** The tree's accessible name. */
  label?: string;
  /** Called with the expanded an interaction asks for. */
  onExpandedChange?: (expanded: readonly string[]) => void;
  /** Called with the selected an interaction asks for. */
  onSelectedChange?: (selected: string) => void;
  /** Called with the selectedIds an interaction asks for. */
  onSelectedIdsChange?: (selectedIds: readonly string[]) => void;
}
