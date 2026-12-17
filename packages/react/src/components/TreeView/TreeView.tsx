"use client";
import { forwardRef, type ReactNode } from "react";
import { useTreeView } from "../../headless/components/TreeView/use-tree-view";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface TreeNode {
  id: string;
  label: string;
  icon?: ReactNode;
  children?: TreeNode[];
  /** When true, this node is a branch whose children may be loaded lazily. */
  hasChildren?: boolean;
  disabled?: boolean;
}

export type TreeSelectionMode = "single" | "multiple";

export interface TreeViewProps {
  /** Root tree data. Each node may contain nested `children`. */
  nodes: TreeNode[];
  /** Ids of nodes initially expanded (uncontrolled). */
  defaultExpanded?: string[];
  /** Controlled expanded ids. When provided, `defaultExpanded` is ignored. */
  expanded?: string[];
  /** Called when a node is expanded or collapsed (with the new expanded list). */
  onExpandedChange?: (expandedIds: string[]) => void;
  /** Single-select callback. */
  onSelect?: (id: string) => void;
  /** Single-selected id. Ignored when `selectionMode="multiple"`. */
  selected?: string;
  /** Selection mode. Default `single`. */
  selectionMode?: TreeSelectionMode;
  /** Controlled list of selected ids (multi-select). */
  selectedIds?: string[];
  /** Default selected ids (multi-select, uncontrolled). */
  defaultSelectedIds?: string[];
  /** Called when multi-select changes. */
  onSelectedIdsChange?: (ids: string[]) => void;
  /** When true, render a checkbox for each node (multi-select tri-state). */
  checkboxes?: boolean;
  /** Lazy-load children. Called when a branch with `hasChildren: true` and no `children` is expanded. */
  loadChildren?: (node: TreeNode) => Promise<TreeNode[]>;
  /** Additional CSS classes merged onto the tree root. */
  className?: string;
  /** Accessible name for the tree (`aria-label`). */
  label?: string;
}

export const TreeView = forwardRef<HTMLUListElement, TreeViewProps>(
  (
    {
      nodes,
      defaultExpanded = [],
      expanded,
      onExpandedChange,
      onSelect,
      selected,
      selectionMode = "single",
      selectedIds,
      defaultSelectedIds = [],
      onSelectedIdsChange,
      checkboxes = false,
      loadChildren,
      className,
      label,
    },
    ref,
  ) => {
    const controller = useTreeView<TreeNode>({
      nodes,
      defaultExpanded,
      expanded,
      onExpandedChange,
      onSelect,
      selected,
      selectionMode,
      selectedIds,
      defaultSelectedIds,
      onSelectedIdsChange,
      checkboxes,
      loadChildren,
      label,
    });

    const renderNode = (node: TreeNode, depth: number): ReactNode => {
      const children = controller.childrenOf(node);
      const showChildren =
        controller.isBranch(node) && controller.isExpanded(node.id) && children.length > 0;
      // A checkbox's mixed state is a property only, not an attribute: it is set on the element.
      const checkState = checkboxes ? controller.checkState(node) : undefined;

      return (
        <li key={node.id} {...domProps(controller.getItemProps(node))} className="wui-tree__item">
          <button {...domProps(controller.getTriggerProps(node, depth))} className="wui-tree__node">
            <span {...domProps(controller.getIndicatorProps(node))} className="wui-tree__toggle">
              {controller.isBranch(node) ? "\u25B6" : ""}
            </span>
            {checkboxes && (
              <input
                {...domProps(controller.getCheckboxProps(node))}
                className="wui-tree__checkbox"
                ref={(el) => {
                  if (el) el.indeterminate = checkState === "indeterminate";
                }}
              />
            )}
            {node.icon && (
              <span className="wui-tree__icon" aria-hidden="true">
                {node.icon}
              </span>
            )}
            <span className="wui-tree__label">{node.label}</span>
            {controller.isLoading(node.id) && (
              <span className="wui-tree__loading" aria-hidden="true">
                {"\u2026"}
              </span>
            )}
          </button>
          {showChildren && (
            <ul {...domProps(controller.getBranchProps(node))} className="wui-tree__group">
              {children.map((child) => renderNode(child, depth + 1))}
            </ul>
          )}
        </li>
      );
    };

    return (
      <ul ref={ref} {...domProps(controller.getRootProps())} className={cn("wui-tree", className)}>
        {controller.getNodes().map((node) => renderNode(node, 0))}
      </ul>
    );
  },
);
TreeView.displayName = "TreeView";
