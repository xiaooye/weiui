// Generated from packages/core/src/blueprint/components/tree-view.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated e74aac87e2d8b2e2
import { type TreeNode, type TreeViewSelectionMode, treeViewStrings } from "@weiui/core";
import { createTreeViewController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { empty } from "./runtime/expr.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, text } from "./runtime/render.js";

/** The events `<wui-tree-view>` and its parts dispatch. */
export interface WuiTreeViewEventMap extends HTMLElementEventMap {
  /** The expanded a user asked for. Cancelable: preventing it keeps the expanded as it was. */
  "expanded-change": CustomEvent<readonly string[]>;
  /** The selected a user asked for. Cancelable: preventing it keeps the selected as it was. */
  "selected-change": CustomEvent<string>;
  /**
   * The selectedIds a user asked for. Cancelable: preventing it keeps the selectedIds as it was.
   */
  "selected-ids-change": CustomEvent<readonly string[]>;
}

/** TreeView's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "tree-view",
  root: {
    n: "TreeView",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["ul", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-tree"], { d: { role: "list" } });
        },
        (pl: Place) => {
          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
            for (const v of list(of)) {
              const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["node", v]]));
              const k1 = JSON.stringify((it(x1, "node") as unknown as Dyn)?.id);
              el(
                x1,
                pl,
                `${k}.${k1}.3`,
                {
                  m: ["li", "item"],
                  q: [
                    ["div", "trigger"],
                    ["span", "indicator"],
                    ["input", "checkbox"],
                    ["ul", "branch"],
                  ],
                },
                (node: Element) => {
                  w(x1, node, x1.c.getItemProps?.(it(x1, "node")), ["wui-tree__item"]);
                },
                (pl: Place) => {
                  el(
                    x1,
                    pl,
                    `${k}.${k1}.4`,
                    {
                      m: ["div", "trigger"],
                      q: [
                        ["span", "indicator"],
                        ["input", "checkbox"],
                      ],
                    },
                    (node: Element) => {
                      w(x1, node, x1.c.getTriggerProps?.(it(x1, "node")), ["wui-tree__node"]);
                    },
                    (pl: Place) => {
                      el(
                        x1,
                        pl,
                        `${k}.${k1}.5`,
                        { m: ["span", "indicator"] },
                        (node: Element) => {
                          w(x1, node, x1.c.getIndicatorProps?.(it(x1, "node")), [
                            "wui-tree__toggle",
                          ]);
                        },
                        (pl: Place) => {
                          if (x1.c.isBranch?.(it(x1, "node"))) {
                            lit(x1, pl, `${k}.${k1}.7`, "▶");
                          } else {
                          }
                        },
                      );
                      if (x1.p("checkboxes")) {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.9`,
                          { m: ["input", "checkbox"] },
                          (node: Element) => {
                            w(
                              x1,
                              node,
                              x1.c.getCheckboxProps?.(it(x1, "node")),
                              ["wui-tree__checkbox"],
                              {
                                a: {
                                  indeterminate:
                                    (x1.c.checkState?.(it(x1, "node")) as unknown) ===
                                    "indeterminate",
                                },
                              },
                            );
                          },
                        );
                      } else {
                        hide(x1, [["input", "checkbox"]]);
                      }
                      if ((it(x1, "node") as unknown as Dyn)?.icon) {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.11`,
                          { m: ["span"] },
                          (node: Element) => {
                            w(x1, node, undefined, ["wui-tree__icon"], {
                              a: { "aria-hidden": "true" },
                            });
                          },
                          (pl: Place) => {
                            text(x1, pl, `${k}.${k1}.12`, (it(x1, "node") as unknown as Dyn)?.icon);
                          },
                        );
                      } else {
                      }
                      el(
                        x1,
                        pl,
                        `${k}.${k1}.13`,
                        { m: ["span"] },
                        (node: Element) => {
                          w(x1, node, undefined, ["wui-tree__label"]);
                        },
                        (pl: Place) => {
                          text(x1, pl, `${k}.${k1}.14`, (it(x1, "node") as unknown as Dyn)?.label);
                        },
                      );
                      if (x1.c.isLoading?.((it(x1, "node") as unknown as Dyn)?.id)) {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.16`,
                          { m: ["span"] },
                          (node: Element) => {
                            w(x1, node, undefined, ["wui-tree__loading"], {
                              a: { "aria-hidden": "true" },
                            });
                          },
                          (pl: Place) => {
                            lit(x1, pl, `${k}.${k1}.17`, "…");
                          },
                        );
                      } else {
                      }
                    },
                  );
                  if (
                    x1.c.isBranch?.(it(x1, "node")) &&
                    x1.c.isExpanded?.((it(x1, "node") as unknown as Dyn)?.id) &&
                    !empty(x1.c.childrenOf?.(it(x1, "node")))
                  ) {
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.19`,
                      { m: ["ul", "branch"] },
                      (node: Element) => {
                        w(x1, node, x1.c.getBranchProps?.(it(x1, "node")), ["wui-tree__group"]);
                      },
                      (pl: Place) => {
                        each1(x1, pl, `${k}.${k1}.20`, x1.c.childrenOf?.(it(x1, "node")));
                      },
                    );
                  } else {
                    hide(x1, [["ul", "branch"]]);
                  }
                },
              );
            }
          };
          each1(x, pl, "2", x.c.getNodes?.());
        },
      );
    },
    p: {
      id: [2],
      nodes: [88],
      defaultExpanded: [8, undefined, undefined, "expanded"],
      selectionMode: [2, "single"],
      defaultSelectedIds: [8, undefined, undefined, "selectedIds"],
      checkboxes: [1, false],
      loadChildren: [16],
      label: [2],
    },
    b: [[checks, { c: { name: "TreeView", visible: "TreeView" } }]],
  },
  k: ["branch", "checkbox", "indicator", "item", "root", "trigger"],
  models: {
    expanded: [8, "expanded-change", () => undefined, "defaultExpanded"],
    selected: [2, "selected-change", () => undefined],
    selectedIds: [8, "selected-ids-change", () => undefined, "defaultSelectedIds"],
  },
  ctl: (x: X) =>
    createTreeViewController({
      id: x.s.id(),
      nodes: () => x.p("nodes"),
      expanded: () => ov(x.s, "expanded"),
      defaultExpanded: x.p("defaultExpanded"),
      onExpandedChange: (v: unknown) => ch(x.s, undefined, "expanded", v),
      selectionMode: () => x.p("selectionMode"),
      selected: () => ov(x.s, "selected"),
      onSelectedChange: (v: unknown) => ch(x.s, undefined, "selected", v),
      selectedIds: () => ov(x.s, "selectedIds"),
      defaultSelectedIds: x.p("defaultSelectedIds"),
      onSelectedIdsChange: (v: unknown) => ch(x.s, undefined, "selectedIds", v),
      checkboxes: () => x.p("checkboxes"),
      get loadChildren() {
        return x.p("loadChildren");
      },
      label: () => x.p("label"),
      locale: () => locale(x.s.h),
      strings: () => treeViewStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-tree-view>`: TreeView, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiTreeViewElement extends WuiElement<WuiTreeViewEventMap> {
  static override readonly family: Family = family;

  /** The tree's top-level nodes. */
  declare nodes: readonly TreeNode<string>[];

  declare selectionMode: TreeViewSelectionMode;

  /** Each node carries a checkbox; choosing a node checks it and everything below it. */
  declare checkboxes: boolean;

  /**
   * Brings the children of a branch marked `hasChildren` that has none yet, when it opens.
   * Returning nothing loads nothing.
   */
  declare loadChildren:
    | ((node: TreeNode<string>) => Promise<readonly TreeNode<string>[]>)
    | undefined;

  /** The tree's accessible name. */
  declare label: string | undefined;

  /**
   * The expanded now: setting it changes it without an event. Its attribute `expanded` is where
   * it starts (the branches open at first, when the tree holds that itself).
   */
  declare expanded: readonly string[];

  /**
   * The selected now: setting it changes it without an event. Its attribute `selected` is where
   * it starts.
   */
  declare selected: string;

  /**
   * The selectedIds now: setting it changes it without an event. Its attribute `selected-ids` is
   * where it starts (the nodes chosen at first in a multiple selection, when the tree holds them
   * itself).
   */
  declare selectedIds: readonly string[];
}

/** Registers `<wui-tree-view>`; safe to call more than once. */
export function defineTreeView(): void {
  define("wui-tree-view", WuiTreeViewElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tree-view": WuiTreeViewElement;
  }
}
