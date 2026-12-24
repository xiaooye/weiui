// Generated from packages/core/src/blueprint/components/tree-view.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b7c325eda5d247f5
"use client";
import type {
  TreeNode,
  TreeViewController,
  TreeViewNode,
  TreeViewSelectionMode,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
} from "react";
import { useTreeView } from "../../headless/components/TreeView/use-tree-view";
import { useAccessibleNameRef } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** What TreeView gives its parts: a new object each render, so that each reads the controller afresh. */
const TreeViewContext = /* @__PURE__ */ createContext<{
  readonly controller: TreeViewController<TreeViewNode>;
} | null>(null);

export interface TreeViewProps
  extends Omit<
    ComponentPropsWithoutRef<"ul">,
    | "checkboxes"
    | "children"
    | "defaultExpanded"
    | "defaultSelectedIds"
    | "expanded"
    | "label"
    | "loadChildren"
    | "nodes"
    | "onExpandedChange"
    | "onSelectedChange"
    | "onSelectedIdsChange"
    | "selected"
    | "selectedIds"
    | "selectionMode"
  > {
  /** The tree's top-level nodes. */
  nodes: readonly TreeNode<ReactNode>[];
  /**
   * The owner's expanded, while it holds one: shown as given, and changes are only reported. With
   * `onExpandedChange`, the owner holds it.
   */
  expanded?: readonly string[];
  /** The branches open at first, when the tree holds that itself. */
  defaultExpanded?: readonly string[];
  selectionMode?: TreeViewSelectionMode;
  /**
   * The owner's selected, while it holds one: shown as given, and changes are only reported. With
   * `onSelectedChange`, the owner holds it.
   */
  selected?: string;
  /**
   * The owner's selectedIds, while it holds one: shown as given, and changes are only reported.
   * With `onSelectedIdsChange`, the owner holds it.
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
  loadChildren?: (node: TreeNode<ReactNode>) => Promise<readonly TreeNode<ReactNode>[]>;
  /** The tree's accessible name. */
  label?: string;
  /** Called with the expanded an interaction asks for. */
  onExpandedChange?: (expanded: string[]) => void;
  /** Called with the node a click, Enter or Space chooses, in either selection mode. */
  onSelectedChange?: (id: string) => void;
  /** Called with the selectedIds an interaction asks for. */
  onSelectedIdsChange?: (ids: string[]) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const TreeView = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLUListElement, TreeViewProps>(function TreeView(
    {
      nodes,
      expanded,
      defaultExpanded,
      selectionMode = "single",
      selected,
      selectedIds,
      defaultSelectedIds,
      checkboxes = false,
      loadChildren,
      label,
      onExpandedChange,
      onSelectedChange,
      onSelectedIdsChange,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useTreeView({
      id: rest.id,
      nodes,
      expanded,
      defaultExpanded,
      onExpandedChange,
      selectionMode,
      selected,
      onSelectedChange,
      selectedIds,
      defaultSelectedIds,
      onSelectedIdsChange,
      checkboxes,
      loadChildren,
      label,
    });
    const nameRef = useAccessibleNameRef<HTMLUListElement>("TreeView", false, ref);
    return (
      <TreeViewContext.Provider value={{ controller }}>
        <ul
          ref={nameRef}
          {...domProps<ComponentPropsWithoutRef<"ul">>(controller.getRootProps(), rest)}
          className={cn("wui-tree", className)}
        >
          {(function renderNodes(list: ReturnType<typeof controller.getNodes>): ReactNode {
            return list.map((node) => (
              <Fragment key={node.id}>
                <li
                  {...domProps<ComponentPropsWithoutRef<"li">>(controller.getItemProps(node))}
                  className="wui-tree__item"
                >
                  <div
                    {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTriggerProps(node))}
                    className="wui-tree__node"
                  >
                    <span
                      {...domProps<ComponentPropsWithoutRef<"span">>(
                        controller.getIndicatorProps(node),
                      )}
                      className="wui-tree__toggle"
                    >
                      {controller.isBranch(node) ? "▶" : null}
                    </span>
                    {checkboxes ? (
                      <input
                        {...domProps<ComponentPropsWithoutRef<"input">>(
                          controller.getCheckboxProps(node),
                        )}
                        ref={(element: HTMLInputElement | null) => {
                          if (element)
                            element.indeterminate = controller.checkState(node) === "indeterminate";
                        }}
                        className="wui-tree__checkbox"
                      />
                    ) : null}
                    {node.icon ? (
                      <span aria-hidden="true" className="wui-tree__icon">
                        {node.icon}
                      </span>
                    ) : null}
                    <span className="wui-tree__label">{node.label}</span>
                    {controller.isLoading(node.id) ? (
                      <span aria-hidden="true" className="wui-tree__loading">
                        {"…"}
                      </span>
                    ) : null}
                  </div>
                  {controller.isBranch(node) &&
                  controller.isExpanded(node.id) &&
                  !(controller.childrenOf(node).length === 0) ? (
                    <ul
                      {...domProps<ComponentPropsWithoutRef<"ul">>(controller.getBranchProps(node))}
                      className="wui-tree__group"
                    >
                      {renderNodes(controller.childrenOf(node))}
                    </ul>
                  ) : null}
                </li>
              </Fragment>
            ));
          })(controller.getNodes())}
        </ul>
      </TreeViewContext.Provider>
    );
  }),
  { displayName: "TreeView" },
);
