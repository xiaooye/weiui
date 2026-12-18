import { createTreeViewController, type TreeViewController, type TreeViewNode } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics, useUniqueValues } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseTreeViewOptions<Node extends TreeViewNode> {
  /** The root's ID. Generated when absent. */
  id?: string;
  /** The tree's top-level nodes. */
  nodes: readonly Node[];
  /** The branches open at first, when the tree holds that itself. */
  defaultExpanded?: readonly string[];
  /** The open branches, when the owner holds them. */
  expanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  /** @default "single" */
  selectionMode?: "single" | "multiple";
  /** The chosen node of a single selection. */
  selected?: string;
  onSelectedChange?: (id: string) => void;
  /** The nodes chosen at first in a multiple selection, when the tree holds them itself. */
  defaultSelectedIds?: readonly string[];
  /** The nodes chosen in a multiple selection, when the owner holds them. */
  selectedIds?: readonly string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  /** Each node carries a tri-state checkbox. */
  checkboxes?: boolean;
  /** Brings the children of a branch marked `hasChildren` when it first opens. */
  loadChildren?: (node: Node) => Promise<readonly Node[]>;
  /** The tree's accessible name. */
  label?: string;
}

/**
 * Core's tree view, bound to the calling component: the component renders again when the tree
 * changes, and the controller always reads the options of the latest render.
 */
export function useTreeView<Node extends TreeViewNode>(
  options: UseTreeViewOptions<Node>,
): TreeViewController<Node> {
  const generatedId = useId("tree-view");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("TreeView", options, [
    ["expanded", "onExpandedChange"],
    ["selected", "onSelectedChange"],
    ["selectedIds", "onSelectedIdsChange"],
  ]);
  useUniqueValues("TreeView", "node", options.nodes, nodeIds);
  const text = useLocalizedOptions("treeView");
  const [controller] = useCoreController(() =>
    createTreeViewController<Node>({
      ...text,
      id: options.id ?? generatedId,
      defaultExpanded: options.defaultExpanded,
      defaultSelectedIds: options.defaultSelectedIds,
      nodes: () => latest.current.nodes,
      expanded: () => latest.current.expanded,
      onExpandedChange: (next) => latest.current.onExpandedChange?.([...next]),
      selectionMode: () => latest.current.selectionMode ?? "single",
      selected: () => latest.current.selected,
      onSelectedChange: (id) => latest.current.onSelectedChange?.(id),
      selectedIds: () => latest.current.selectedIds,
      onSelectedIdsChange: (next) => latest.current.onSelectedIdsChange?.([...next]),
      checkboxes: () => latest.current.checkboxes ?? false,
      loadChildren: (node) => latest.current.loadChildren?.(node),
      label: () => latest.current.label,
    }),
  );
  return controller;
}

function nodeIds(nodes: readonly TreeViewNode[]): string[] {
  return nodes.flatMap((node) => [node.id, ...nodeIds(node.children ?? [])]);
}
