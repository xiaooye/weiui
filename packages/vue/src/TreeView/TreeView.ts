// Generated from packages/core/src/blueprint/components/tree-view.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 2c3f9637f4897b68
import {
  createTreeViewController,
  type TreeNode,
  type TreeViewController,
  type TreeViewSelectionMode,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, useId, type VNodeChild } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed } from "../binding/diagnostics";
import { partProps } from "../binding/part-props";
import { eachTree } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const TreeViewContext =
  /* @__PURE__ */ createContext<BindingOf<TreeViewController>>("TreeView");

export const TreeView = /* @__PURE__ */ defineComponent({
  name: "WuiTreeView",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The tree's top-level nodes. */
    nodes: { type: Array as PropType<readonly TreeNode<VNodeChild>[]>, required: true },
    /**
     * The owner's expanded, while it holds one: shown as given, and changes are only reported.
     * `v-model:expanded`.
     */
    expanded: { type: Array as PropType<readonly string[]> },
    /** The branches open at first, when the tree holds that itself. */
    defaultExpanded: { type: Array as PropType<readonly string[]> },
    selectionMode: { type: String as PropType<TreeViewSelectionMode>, default: "single" },
    /**
     * The owner's selected, while it holds one: shown as given, and changes are only reported.
     * `v-model:selected`.
     */
    selected: String,
    /**
     * The owner's selectedIds, while it holds one: shown as given, and changes are only reported.
     * `v-model:selectedIds`.
     */
    selectedIds: { type: Array as PropType<readonly string[]> },
    /** The nodes chosen at first in a multiple selection, when the tree holds them itself. */
    defaultSelectedIds: { type: Array as PropType<readonly string[]> },
    /** Each node carries a checkbox; choosing a node checks it and everything below it. */
    checkboxes: Boolean,
    /**
     * Brings the children of a branch marked `hasChildren` that has none yet, when it opens.
     * Returning nothing loads nothing.
     */
    loadChildren: {
      type: Function as PropType<
        (node: TreeNode<VNodeChild>) => Promise<readonly TreeNode<VNodeChild>[]>
      >,
    },
    /** The tree's accessible name. */
    label: String,
  },
  emits: {
    "update:expanded": (_value: readonly string[]) => true,
    "update:selected": (_value: string) => true,
    "update:selectedIds": (_value: readonly string[]) => true,
  },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const generatedId = useId();
    const binding = bindController(() =>
      createTreeViewController({
        id: props.id ?? generatedId,
        nodes: () => props.nodes,
        expanded: () => props.expanded,
        defaultExpanded: props.defaultExpanded,
        onExpandedChange: (value) => emit("update:expanded", [...value]),
        selectionMode: () => props.selectionMode,
        selected: () => props.selected,
        onSelectedChange: (value) => emit("update:selected", value),
        selectedIds: () => props.selectedIds,
        defaultSelectedIds: props.defaultSelectedIds,
        onSelectedIdsChange: (value) => emit("update:selectedIds", [...value]),
        checkboxes: () => props.checkboxes,
        get loadChildren() {
          return props.loadChildren;
        },
        label: () => props.label,
        locale: () => env().locale,
        strings: () => env().strings?.treeView,
      }),
    );
    TreeViewContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "ul",
        {
          ...partProps(controller.getRootProps(), attrs),
          ...diagnosed({ name: "TreeView", visible: "TreeView" }),
          class: ["wui-tree", attrs.class],
        },
        eachTree(controller.getNodes(), (node, nodes) =>
          h(Fragment, { key: node?.id }, [
            h("li", { ...partProps(controller.getItemProps(node)), class: "wui-tree__item" }, [
              h(
                "div",
                { ...partProps(controller.getTriggerProps(node)), class: "wui-tree__node" },
                [
                  h(
                    "span",
                    { ...partProps(controller.getIndicatorProps(node)), class: "wui-tree__toggle" },
                    [controller.isBranch(node) ? "▶" : null],
                  ),
                  props.checkboxes
                    ? h("input", {
                        ...partProps(controller.getCheckboxProps(node), {
                          indeterminate: controller.checkState(node) === "indeterminate",
                        }),
                        class: "wui-tree__checkbox",
                      })
                    : null,
                  node?.icon
                    ? h("span", { "aria-hidden": "true", class: "wui-tree__icon" }, node?.icon)
                    : null,
                  h("span", { class: "wui-tree__label" }, node?.label),
                  controller.isLoading(node?.id)
                    ? h("span", { "aria-hidden": "true", class: "wui-tree__loading" }, "…")
                    : null,
                ],
              ),
              controller.isBranch(node) &&
              controller.isExpanded(node?.id) &&
              !(controller.childrenOf(node).length === 0)
                ? h(
                    "ul",
                    { ...partProps(controller.getBranchProps(node)), class: "wui-tree__group" },
                    nodes(controller.childrenOf(node)),
                  )
                : null,
            ]),
          ]),
        ),
      );
    };
  },
});
