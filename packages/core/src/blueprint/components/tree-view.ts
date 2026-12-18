/*
 * A tree view: the nodes it is given, each a treeitem, rendered as deep as the data goes. One tab
 * stop, moved by the arrow keys; Enter, Space or a click chooses a node (`v-model:selected`, or
 * `v-model:selectedIds` in a multiple selection) and opens or closes a branch
 * (`v-model:expanded`). With `checkboxes`, each node checks itself and everything below it.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  each,
  el,
  empty,
  eq,
  from,
  get,
  item,
  none,
  not,
  prop,
  recurse,
  text,
  update,
  when,
} from "../format";

const node = item("node");
const id = get(node, "id");

export const treeView = blueprint({
  name: "TreeView",
  controller: "TreeView",
  // A node may carry an icon, the runtime's content (React's `ReactNode`).
  typeArguments: { Node: "TreeNode<Content>" },
  options: {
    nodes: asProp({ required: true }),
    expanded: asModel({ current: none }),
    selectionMode: asProp(),
    // A single selection is the owner's alone; Core reports the node chosen, in either mode.
    selected: asModel({ current: none }),
    onSelectedChange: from(update("selected")),
    selectedIds: asModel({ current: none }),
    checkboxes: asProp(),
    loadChildren: asProp(),
    label: asProp(),
  },
  parts: {
    TreeView: {
      tag: "ul",
      part: "root",
      class: ["wui-tree"],
      children: [
        each(
          call("getNodes"),
          "node",
          [
            el("li", {
              part: "item",
              args: [node],
              class: ["wui-tree__item"],
              children: [
                // The row takes no focus: its treeitem does, so that its states are read with it.
                el("div", {
                  part: "trigger",
                  args: [node],
                  class: ["wui-tree__node"],
                  children: [
                    el("span", {
                      part: "indicator",
                      args: [node],
                      class: ["wui-tree__toggle"],
                      children: [when(call("isBranch", node), ["▶"])],
                    }),
                    when(prop("checkboxes"), [
                      el("input", {
                        part: "checkbox",
                        args: [node],
                        class: ["wui-tree__checkbox"],
                        // The mixed state is a property of the input, not an attribute.
                        attrs: {
                          indeterminate: eq(call("checkState", node), "indeterminate"),
                        },
                        children: [],
                      }),
                    ]),
                    when(get(node, "icon"), [
                      el("span", {
                        class: ["wui-tree__icon"],
                        attrs: { "aria-hidden": "true" },
                        children: [text(get(node, "icon"))],
                      }),
                    ]),
                    el("span", {
                      class: ["wui-tree__label"],
                      children: [text(get(node, "label"))],
                    }),
                    when(call("isLoading", id), [
                      el("span", {
                        class: ["wui-tree__loading"],
                        attrs: { "aria-hidden": "true" },
                        children: ["…"],
                      }),
                    ]),
                  ],
                }),
                when(
                  and(
                    call("isBranch", node),
                    call("isExpanded", id),
                    not(empty(call("childrenOf", node))),
                  ),
                  [
                    el("ul", {
                      part: "branch",
                      args: [node],
                      class: ["wui-tree__group"],
                      children: [recurse("nodes", call("childrenOf", node))],
                    }),
                  ],
                ),
              ],
            }),
          ],
          id,
          "nodes",
        ),
      ],
    },
  },
});
