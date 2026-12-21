// Generated from packages/core/src/blueprint/components/transfer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4991ca4baaf471c1
import {
  announceFormValue,
  type CollectionItem,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  transferStrings,
} from "@weiui/core";
import { createTransferController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat } from "./runtime/expr.js";
import { dom } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { binding, ch, mv, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, text } from "./runtime/render.js";

/** The events `<wui-transfer>` and its parts dispatch. */
export interface WuiTransferEventMap extends HTMLElementEventMap {
  /**
   * The targetValues a user asked for. Cancelable: preventing it keeps the targetValues as it
   * was.
   */
  "target-values-change": CustomEvent<readonly string[]>;
}

/** Transfer's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "transfer",
  root: {
    n: "Transfer",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(
            x,
            node,
            fieldValidityProps(
              (x.c.getRootProps?.() ?? {}) as never,
              ctx(x, "wui-field") as never,
              formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
            ),
            ["wui-transfer"],
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "source"],
              q: [
                ["label"],
                ["input", "selectAll"],
                ["input", "search"],
                ["div", "list"],
                ["div", "item"],
                ["input", "itemCheckbox"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getPanelProps?.("source"), ["wui-transfer__list"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["div"], q: [["label"], ["input", "selectAll"]] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-transfer__header"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "4",
                    { m: ["label"], q: [["input", "selectAll"]] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-transfer__header-label"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "5",
                        { m: ["input", "selectAll"], r: "sourceSelectAll" },
                        (node: Element) => {
                          w(
                            x,
                            node,
                            x.c.getSelectAllProps?.("source"),
                            ["wui-transfer__select-all"],
                            { pc: 1 },
                          );
                          dom(node, {
                            checked: (x.c.getCheckedState?.("source") as unknown) === true,
                            indeterminate: (x.c.getCheckedState?.("source") as unknown) === "mixed",
                          });
                        },
                      );
                      el(x, pl, "6", { m: ["span"] }, undefined, (pl: Place) => {
                        text(x, pl, "7", x.p("sourceTitle") ?? transferStrings.sourceTitle);
                      });
                    },
                  );
                  el(
                    x,
                    pl,
                    "8",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, [], {
                        s: {
                          "font-size": "var(--wui-font-size-xs)",
                          color: "var(--wui-color-muted-foreground)",
                        },
                      });
                    },
                    (pl: Place) => {
                      text(
                        x,
                        pl,
                        "9",
                        concat(
                          (x.c.getCount?.("source") as unknown as Dyn)?.checked,
                          "/",
                          (x.c.getCount?.("source") as unknown as Dyn)?.shown,
                        ),
                      );
                    },
                  );
                },
              );
              if (x.p("searchable")) {
                el(
                  x,
                  pl,
                  "11",
                  { m: ["div"], q: [["input", "search"]] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-transfer__search-wrap"]);
                  },
                  (pl: Place) => {
                    el(x, pl, "12", { m: ["input", "search"] }, (node: Element) => {
                      w(x, node, x.c.getSearchProps?.("source"), ["wui-transfer__search"], {
                        a: {
                          placeholder:
                            x.p("searchPlaceholder") ?? transferStrings.searchPlaceholder,
                        },
                        on: {
                          input: (v: Event) =>
                            x.c.setSearch?.(
                              "source",
                              (v?.target as HTMLInputElement | null | undefined)?.value,
                            ),
                        },
                      });
                    });
                  },
                );
              } else {
                hide(x, [["input", "search"]]);
              }
              el(
                x,
                pl,
                "13",
                {
                  m: ["div", "list"],
                  q: [
                    ["div", "item"],
                    ["input", "itemCheckbox"],
                  ],
                },
                (node: Element) => {
                  w(x, node, x.c.getListProps?.("source"), ["wui-transfer__items"]);
                },
                (pl: Place) => {
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const [i1, v] of list(of).entries()) {
                      const x1 = x.at(
                        new Map<string, unknown>([
                          ...(x.i ?? []),
                          ["sourceItem", v],
                          ["sourceIndex", i1],
                        ]),
                      );
                      const k1 = JSON.stringify((it(x1, "sourceItem") as unknown as Dyn)?.value);
                      el(
                        x1,
                        pl,
                        `${k}.${k1}.15`,
                        { m: ["div", "item"], q: [["input", "itemCheckbox"]] },
                        (node: Element) => {
                          w(x1, node, x1.c.getItemProps?.("source", it(x1, "sourceIndex")), [
                            "wui-transfer__item",
                          ]);
                        },
                        (pl: Place) => {
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.16`,
                            { m: ["input", "itemCheckbox"] },
                            (node: Element) => {
                              w(
                                x1,
                                node,
                                x1.c.getItemCheckboxProps?.("source", it(x1, "sourceIndex")),
                                [],
                              );
                            },
                          );
                          text(
                            x1,
                            pl,
                            `${k}.${k1}.17`,
                            (it(x1, "sourceItem") as unknown as Dyn)?.label,
                          );
                        },
                      );
                    }
                  };
                  each1(x, pl, "14", x.c.getItems?.("source"));
                },
              );
            },
          );
          el(
            x,
            pl,
            "18",
            {
              m: ["div", "controls"],
              q: [
                ["button", "moveTrigger"],
                ["button", "moveTrigger"],
                ["button", "moveTrigger"],
                ["button", "moveTrigger"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getControlsProps?.(), ["wui-transfer__actions"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "19",
                { m: ["button", "moveTrigger"] },
                (node: Element) => {
                  w(x, node, x.c.getMoveTriggerProps?.("source", "all"), [
                    "wui-transfer__move-btn",
                  ]);
                },
                (pl: Place) => {
                  lit(x, pl, "20", "»");
                },
              );
              el(
                x,
                pl,
                "21",
                { m: ["button", "moveTrigger"] },
                (node: Element) => {
                  w(x, node, x.c.getMoveTriggerProps?.("source", "checked"), [
                    "wui-transfer__move-btn",
                  ]);
                },
                (pl: Place) => {
                  lit(x, pl, "22", "›");
                },
              );
              el(
                x,
                pl,
                "23",
                { m: ["button", "moveTrigger"] },
                (node: Element) => {
                  w(x, node, x.c.getMoveTriggerProps?.("target", "checked"), [
                    "wui-transfer__move-btn",
                  ]);
                },
                (pl: Place) => {
                  lit(x, pl, "24", "‹");
                },
              );
              el(
                x,
                pl,
                "25",
                { m: ["button", "moveTrigger"] },
                (node: Element) => {
                  w(x, node, x.c.getMoveTriggerProps?.("target", "all"), [
                    "wui-transfer__move-btn",
                  ]);
                },
                (pl: Place) => {
                  lit(x, pl, "26", "«");
                },
              );
            },
          );
          el(
            x,
            pl,
            "27",
            {
              m: ["div", "target"],
              q: [
                ["label"],
                ["input", "selectAll"],
                ["input", "search"],
                ["div", "list"],
                ["div", "item"],
                ["input", "itemCheckbox"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getPanelProps?.("target"), ["wui-transfer__list"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "28",
                { m: ["div"], q: [["label"], ["input", "selectAll"]] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-transfer__header"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "29",
                    { m: ["label"], q: [["input", "selectAll"]] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-transfer__header-label"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "30",
                        { m: ["input", "selectAll"], r: "targetSelectAll" },
                        (node: Element) => {
                          w(
                            x,
                            node,
                            x.c.getSelectAllProps?.("target"),
                            ["wui-transfer__select-all"],
                            { pc: 1 },
                          );
                          dom(node, {
                            checked: (x.c.getCheckedState?.("target") as unknown) === true,
                            indeterminate: (x.c.getCheckedState?.("target") as unknown) === "mixed",
                          });
                        },
                      );
                      el(x, pl, "31", { m: ["span"] }, undefined, (pl: Place) => {
                        text(x, pl, "32", x.p("targetTitle") ?? transferStrings.targetTitle);
                      });
                    },
                  );
                  el(
                    x,
                    pl,
                    "33",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, [], {
                        s: {
                          "font-size": "var(--wui-font-size-xs)",
                          color: "var(--wui-color-muted-foreground)",
                        },
                      });
                    },
                    (pl: Place) => {
                      text(
                        x,
                        pl,
                        "34",
                        concat(
                          (x.c.getCount?.("target") as unknown as Dyn)?.checked,
                          "/",
                          (x.c.getCount?.("target") as unknown as Dyn)?.shown,
                        ),
                      );
                    },
                  );
                },
              );
              if (x.p("searchable")) {
                el(
                  x,
                  pl,
                  "36",
                  { m: ["div"], q: [["input", "search"]] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-transfer__search-wrap"]);
                  },
                  (pl: Place) => {
                    el(x, pl, "37", { m: ["input", "search"] }, (node: Element) => {
                      w(x, node, x.c.getSearchProps?.("target"), ["wui-transfer__search"], {
                        a: {
                          placeholder:
                            x.p("searchPlaceholder") ?? transferStrings.searchPlaceholder,
                        },
                        on: {
                          input: (v: Event) =>
                            x.c.setSearch?.(
                              "target",
                              (v?.target as HTMLInputElement | null | undefined)?.value,
                            ),
                        },
                      });
                    });
                  },
                );
              } else {
                hide(x, [["input", "search"]]);
              }
              el(
                x,
                pl,
                "38",
                {
                  m: ["div", "list"],
                  q: [
                    ["div", "item"],
                    ["input", "itemCheckbox"],
                  ],
                },
                (node: Element) => {
                  w(x, node, x.c.getListProps?.("target"), ["wui-transfer__items"]);
                },
                (pl: Place) => {
                  const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const [i2, v] of list(of).entries()) {
                      const x2 = x.at(
                        new Map<string, unknown>([
                          ...(x.i ?? []),
                          ["targetItem", v],
                          ["targetIndex", i2],
                        ]),
                      );
                      const k2 = JSON.stringify((it(x2, "targetItem") as unknown as Dyn)?.value);
                      el(
                        x2,
                        pl,
                        `${k}.${k2}.40`,
                        { m: ["div", "item"], q: [["input", "itemCheckbox"]] },
                        (node: Element) => {
                          w(x2, node, x2.c.getItemProps?.("target", it(x2, "targetIndex")), [
                            "wui-transfer__item",
                          ]);
                        },
                        (pl: Place) => {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.41`,
                            { m: ["input", "itemCheckbox"] },
                            (node: Element) => {
                              w(
                                x2,
                                node,
                                x2.c.getItemCheckboxProps?.("target", it(x2, "targetIndex")),
                                [],
                              );
                            },
                          );
                          text(
                            x2,
                            pl,
                            `${k}.${k2}.42`,
                            (it(x2, "targetItem") as unknown as Dyn)?.label,
                          );
                        },
                      );
                    }
                  };
                  each2(x, pl, "39", x.c.getItems?.("target"));
                },
              );
            },
          );
          if (x.p("name") !== undefined) {
            const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
              for (const v of list(of)) {
                const x3 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
                const k3 = JSON.stringify(it(x3, "entry"));
                el(x3, pl, `${k}.${k3}.45`, { m: ["input", "hiddenInput"] }, (node: Element) => {
                  w(x3, node, undefined, [], {
                    a: {
                      "data-wui-component": "transfer",
                      "data-part": "hiddenInput",
                      type: "hidden",
                      name: x3.p("name"),
                      form: x3.p("form"),
                      value: it(x3, "entry"),
                      disabled: false,
                      "data-required": x3.p("required") ? "" : undefined,
                      "aria-hidden": "true",
                    },
                  });
                });
              }
            };
            each3(x, pl, "44", mv(x.s, "targetValues"));
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "46", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "transfer",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getRootProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: false,
                value: mv(x.s, "targetValues"),
              },
            });
          });
        },
      );
    },
    p: {
      id: [2],
      sourceItems: [88],
      targetItems: [24],
      defaultTargetValues: [8, undefined, undefined, "targetValues"],
      filter: [16],
      sourceTitle: [2],
      targetTitle: [2],
      name: [2],
      form: [2],
      required: [1, false],
      searchable: [1, false],
      searchPlaceholder: [2],
    },
    rf: [
      ["sourceSelectAll", ["input", "selectAll"]],
      ["targetSelectAll", ["input", "selectAll"]],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => mv(x.s, "targetValues"),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
    ],
  },
  k: [
    "controls",
    "hiddenInput",
    "item",
    "itemCheckbox",
    "list",
    "moveTrigger",
    "root",
    "search",
    "selectAll",
    "source",
    "target",
  ],
  models: {
    targetValues: [
      8,
      "target-values-change",
      (x: X) => x.c.getState?.().targetValues,
      "defaultTargetValues",
    ],
  },
  ctl: (x: X) =>
    createTransferController({
      id: x.s.id(),
      sourceItems: () => x.p("sourceItems"),
      targetItems: () => x.p("targetItems"),
      targetValues: () => ov(x.s, "targetValues"),
      defaultTargetValues: x.p("defaultTargetValues"),
      onTargetValuesChange: (v: unknown) => ch(x.s, undefined, "targetValues", v),
      filter: () => x.p("filter"),
      sourceTitle: () => x.p("sourceTitle"),
      targetTitle: () => x.p("targetTitle"),
      locale: () => locale(x.s.h),
      strings: () => transferStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-transfer>`: Transfer, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiTransferElement extends WuiElement<WuiTransferEventMap> {
  static override readonly family: Family = family;

  /**
   * Every item, on either side. An item is on the target side while its value is a target value.
   */
  declare sourceItems: readonly CollectionItem[];

  /**
   * Items that may be on the target side without being among `sourceItems`. While the transfer
   * holds its own target values and is given no `defaultTargetValues`, they start on the target
   * side.
   */
  declare targetItems: readonly CollectionItem[] | undefined;

  /** Whether an item is among those a list's search asks for, read each time it is needed. */
  declare filter: ListboxFilter<CollectionItem> | undefined;

  /** The source list's heading, which also names its select-all box and search. */
  declare sourceTitle: string | undefined;

  /** The target list's heading. */
  declare targetTitle: string | undefined;

  /** The name each value is submitted under with a form: a hidden input carries each. */
  declare name: string | undefined;

  /** The ID of the form the values are submitted with, when not the one it is in. */
  declare form: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /** Shows a search field above each list that narrows it by its items' labels. */
  declare searchable: boolean;

  /** What each empty search field reads. Default: the strings table's. */
  declare searchPlaceholder: string | undefined;

  /**
   * The targetValues now: setting it changes it without an event. Its attribute `target-values`
   * is where it starts (the target values at first, while the transfer holds its own).
   */
  declare targetValues: readonly string[];
}

/** Registers `<wui-transfer>`; safe to call more than once. */
export function defineTransfer(): void {
  define("wui-transfer", WuiTransferElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-transfer": WuiTransferElement;
  }
}
