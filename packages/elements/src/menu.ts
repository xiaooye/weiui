// Generated from packages/core/src/blueprint/components/menu.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated b385c7bdb4234c4e
import {
  afterExit,
  drawerStrings,
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings,
  type MenuAction,
  menuStrings,
} from "@weiui/core";
import { createMenuController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { collect } from "./runtime/collect.js";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  type State,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { focus } from "./runtime/focus.js";
import { checkIcon, chevronLeftIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, lv, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { pid } from "./runtime/pid.js";
import { locale, platform } from "./runtime/provided.js";
import { advance, el, hide, list, lit, make, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-menu>` and its parts dispatch. */
export interface WuiMenuEventMap extends Omit<HTMLElementEventMap, "select"> {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * Menu's `action`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  action: CustomEvent<unknown>;
  /**
   * Menu's `stepChange`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  stepChange: CustomEvent<unknown>;
  /**
   * MenuContent asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
  /**
   * MenuRadioItem's `select`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  select: CustomEvent<unknown>;
  /**
   * MenuCheckboxItem's checked a user asked for, dispatched on its element; it bubbles.
   * Cancelable: preventing it keeps the checked as it was.
   */
  "checked-change": CustomEvent<boolean>;
}

/** Menu's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "menu",
  root: {
    n: "Menu",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: {
      id: [2],
      moreAfter: [4],
      actions: [24],
      step: [8],
      defaultOpen: [1, false, undefined, "open"],
      side: [2, "bottom"],
      align: [2, "start"],
      offset: [4, 4],
    },
    b: [[dispose, "cancelPending"]],
    sl: { default: [] },
  },
  parts: {
    trigger: {
      n: "MenuTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), ["wui-menu__trigger"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["trigger", 0]],
      b: [[checks, { c: { name: "MenuTrigger", visible: "MenuTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    contextTrigger: {
      n: "MenuContextTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "4",
          { m: ["div", "contextTrigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getContextTriggerProps?.(), ["wui-menu__context-trigger"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["contextTrigger", 0]],
      sl: { default: [["div", "contextTrigger", 1]] },
    },
    content: {
      n: "MenuContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getContentProps?.({ titled: x.p("title") !== undefined }),
              ["wui-menu__content"],
              {
                a: { "data-narrow": (x.p("narrow") as unknown) === "sheet" ? "sheet" : undefined },
              },
            );
          },
          (pl: Place) => {
            if ((x.p("narrow") as unknown) === "sheet") {
              el(
                x,
                pl,
                "8",
                {
                  m: ["div", "sheet"],
                  q: [
                    ["div", "title"],
                    ["div", "separator"],
                    ["div", "item"],
                    ["span", "itemIcon"],
                    ["a", "item"],
                    ["span", "itemIndicator"],
                    ["span", "itemIcon"],
                    ["span", "itemIcon"],
                    ["div", "item"],
                    ["span", "itemIndicator"],
                    ["span", "itemIcon"],
                    ["span", "itemIcon"],
                  ],
                  sl: ["default"],
                  r: "sheet",
                },
                (node: Element) => {
                  w(x, node, x.c.getSheetProps?.(), ["wui-menu__sheet"]);
                },
                (pl: Place) => {
                  el(x, pl, "9", { m: ["span"] }, (node: Element) => {
                    w(x, node, undefined, ["wui-menu__grip"], { a: { "aria-hidden": "true" } });
                  });
                  if (x.p("title") !== undefined) {
                    el(
                      x,
                      pl,
                      "11",
                      { m: ["div", "title"] },
                      (node: Element) => {
                        w(x, node, x.c.getTitleProps?.(), [
                          "wui-menu__title",
                          x.p("wholeTitle") ? "wui-menu__title--whole" : undefined,
                        ]);
                      },
                      (pl: Place) => {
                        text(x, pl, "12", x.p("title"));
                      },
                    );
                  } else {
                    hide(x, [["div", "title"]]);
                  }
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["row", v]]));
                      const k1 = JSON.stringify((it(x1, "row") as unknown as Dyn)?.key);
                      if ((it(x1, "row") as unknown as Dyn)?.parted) {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.15`,
                          { m: ["div", "separator"] },
                          (node: Element) => {
                            w(x1, node, x1.c.getSeparatorProps?.(), ["wui-menu__separator"]);
                          },
                        );
                      } else {
                        hide(x1, [["div", "separator"]]);
                      }
                      if (((it(x1, "row") as unknown as Dyn)?.kind as unknown) === "back") {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.17`,
                          { m: ["div", "item"], q: [["span", "itemIcon"]] },
                          (node: Element) => {
                            w(x1, node, x1.c.getActionRowProps?.(it(x1, "row")), [
                              "wui-menu__item",
                              "wui-menu__back",
                            ]);
                          },
                          (pl: Place) => {
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.18`,
                              { m: ["span", "itemIcon"] },
                              (node: Element) => {
                                w(x1, node, x1.c.getItemIconProps?.(), ["wui-menu__icon"]);
                              },
                              (pl: Place) => {
                                advance(
                                  pl,
                                  make(x1, pl, `${k}.${k1}.19`, () =>
                                    chevronLeftIcon(x1.s.h.ownerDocument),
                                  ),
                                );
                              },
                            );
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.20`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x1, node, undefined, ["wui-sr-only"]);
                              },
                              (pl: Place) => {
                                text(x1, pl, `${k}.${k1}.21`, drawerStrings.back);
                              },
                            );
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.22`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x1, node, undefined, ["wui-menu__label"]);
                              },
                              (pl: Place) => {
                                text(
                                  x1,
                                  pl,
                                  `${k}.${k1}.23`,
                                  (it(x1, "row") as unknown as Dyn)?.label,
                                );
                              },
                            );
                          },
                        );
                      } else {
                        hide(x1, [
                          ["div", "item"],
                          ["span", "itemIcon"],
                        ]);
                      }
                      if (((it(x1, "row") as unknown as Dyn)?.kind as unknown) === "loading") {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.25`,
                          { m: ["div"] },
                          (node: Element) => {
                            w(x1, node, undefined, ["wui-menu__loading"], {
                              a: { role: "status" },
                            });
                          },
                          (pl: Place) => {
                            text(x1, pl, `${k}.${k1}.26`, (it(x1, "row") as unknown as Dyn)?.label);
                          },
                        );
                      } else {
                      }
                      if (((it(x1, "row") as unknown as Dyn)?.kind as unknown) === "link") {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.28`,
                          {
                            m: ["a", "item"],
                            q: [
                              ["span", "itemIndicator"],
                              ["span", "itemIcon"],
                              ["span", "itemIcon"],
                            ],
                          },
                          (node: Element) => {
                            w(x1, node, x1.c.getActionRowProps?.(it(x1, "row")), [
                              "wui-menu__item",
                              (((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.color as unknown) === "destructive"
                                ? "wui-menu__item--destructive"
                                : undefined,
                            ]);
                          },
                          (pl: Place) => {
                            if (
                              ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.checked !== undefined
                            ) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.30`,
                                { m: ["span", "itemIndicator"] },
                                (node: Element) => {
                                  w(
                                    x1,
                                    node,
                                    x1.c.getItemIndicatorProps?.(
                                      ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                        ?.checked,
                                    ),
                                    ["wui-menu__indicator"],
                                  );
                                },
                                (pl: Place) => {
                                  if (
                                    ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                      ?.checked
                                  ) {
                                    advance(
                                      pl,
                                      make(x1, pl, `${k}.${k1}.32`, () =>
                                        checkIcon(x1.s.h.ownerDocument),
                                      ),
                                    );
                                  } else {
                                  }
                                },
                              );
                            } else {
                              hide(x1, [["span", "itemIndicator"]]);
                            }
                            if (
                              ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.icon !== undefined
                            ) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.34`,
                                { m: ["span", "itemIcon"] },
                                (node: Element) => {
                                  w(x1, node, x1.c.getItemIconProps?.(), ["wui-menu__icon"]);
                                },
                                (pl: Place) => {
                                  text(
                                    x1,
                                    pl,
                                    `${k}.${k1}.35`,
                                    ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                      ?.icon,
                                  );
                                },
                              );
                            } else {
                              hide(x1, [["span", "itemIcon"]]);
                            }
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.36`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x1, node, undefined, ["wui-menu__label"]);
                              },
                              (pl: Place) => {
                                text(
                                  x1,
                                  pl,
                                  `${k}.${k1}.37`,
                                  (it(x1, "row") as unknown as Dyn)?.label,
                                );
                                if ((it(x1, "row") as unknown as Dyn)?.help !== undefined) {
                                  el(
                                    x1,
                                    pl,
                                    `${k}.${k1}.39`,
                                    { m: ["span"] },
                                    (node: Element) => {
                                      w(x1, node, undefined, ["wui-menu__description"]);
                                    },
                                    (pl: Place) => {
                                      text(
                                        x1,
                                        pl,
                                        `${k}.${k1}.40`,
                                        (it(x1, "row") as unknown as Dyn)?.help,
                                      );
                                    },
                                  );
                                } else {
                                }
                              },
                            );
                            if ((it(x1, "row") as unknown as Dyn)?.external) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.42`,
                                { m: ["span", "itemIcon"] },
                                (node: Element) => {
                                  w(x1, node, x1.c.getItemIconProps?.(), ["wui-menu__next"]);
                                },
                                (pl: Place) => {
                                  lit(x1, pl, `${k}.${k1}.43`, "↗");
                                },
                              );
                            } else {
                              hide(x1, [["span", "itemIcon"]]);
                            }
                          },
                        );
                      } else {
                        hide(x1, [
                          ["a", "item"],
                          ["span", "itemIndicator"],
                          ["span", "itemIcon"],
                          ["span", "itemIcon"],
                        ]);
                      }
                      if (((it(x1, "row") as unknown as Dyn)?.kind as unknown) === "action") {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.45`,
                          {
                            m: ["div", "item"],
                            q: [
                              ["span", "itemIndicator"],
                              ["span", "itemIcon"],
                              ["span", "itemIcon"],
                            ],
                          },
                          (node: Element) => {
                            w(x1, node, x1.c.getActionRowProps?.(it(x1, "row")), [
                              "wui-menu__item",
                              (((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.color as unknown) === "destructive"
                                ? "wui-menu__item--destructive"
                                : undefined,
                            ]);
                          },
                          (pl: Place) => {
                            if (
                              ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.checked !== undefined
                            ) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.47`,
                                { m: ["span", "itemIndicator"] },
                                (node: Element) => {
                                  w(
                                    x1,
                                    node,
                                    x1.c.getItemIndicatorProps?.(
                                      ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                        ?.checked,
                                    ),
                                    ["wui-menu__indicator"],
                                  );
                                },
                                (pl: Place) => {
                                  if (
                                    ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                      ?.checked
                                  ) {
                                    advance(
                                      pl,
                                      make(x1, pl, `${k}.${k1}.49`, () =>
                                        checkIcon(x1.s.h.ownerDocument),
                                      ),
                                    );
                                  } else {
                                  }
                                },
                              );
                            } else {
                              hide(x1, [["span", "itemIndicator"]]);
                            }
                            if (
                              ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.icon !== undefined
                            ) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.51`,
                                { m: ["span", "itemIcon"] },
                                (node: Element) => {
                                  w(x1, node, x1.c.getItemIconProps?.(), ["wui-menu__icon"]);
                                },
                                (pl: Place) => {
                                  text(
                                    x1,
                                    pl,
                                    `${k}.${k1}.52`,
                                    ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                      ?.icon,
                                  );
                                },
                              );
                            } else {
                              hide(x1, [["span", "itemIcon"]]);
                            }
                            el(
                              x1,
                              pl,
                              `${k}.${k1}.53`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x1, node, undefined, ["wui-menu__label"]);
                              },
                              (pl: Place) => {
                                text(
                                  x1,
                                  pl,
                                  `${k}.${k1}.54`,
                                  (it(x1, "row") as unknown as Dyn)?.label,
                                );
                                if ((it(x1, "row") as unknown as Dyn)?.help !== undefined) {
                                  el(
                                    x1,
                                    pl,
                                    `${k}.${k1}.56`,
                                    { m: ["span"] },
                                    (node: Element) => {
                                      w(x1, node, undefined, ["wui-menu__description"]);
                                    },
                                    (pl: Place) => {
                                      text(
                                        x1,
                                        pl,
                                        `${k}.${k1}.57`,
                                        (it(x1, "row") as unknown as Dyn)?.help,
                                      );
                                    },
                                  );
                                } else {
                                }
                              },
                            );
                            if (
                              ((it(x1, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                ?.actions !== undefined
                            ) {
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.59`,
                                { m: ["span", "itemIcon"] },
                                (node: Element) => {
                                  w(x1, node, x1.c.getItemIconProps?.(), [
                                    "wui-menu__icon",
                                    "wui-menu__next",
                                  ]);
                                },
                                (pl: Place) => {
                                  advance(
                                    pl,
                                    make(x1, pl, `${k}.${k1}.60`, () =>
                                      chevronLeftIcon(x1.s.h.ownerDocument),
                                    ),
                                  );
                                },
                              );
                            } else {
                              hide(x1, [["span", "itemIcon"]]);
                            }
                          },
                        );
                      } else {
                        hide(x1, [
                          ["div", "item"],
                          ["span", "itemIndicator"],
                          ["span", "itemIcon"],
                          ["span", "itemIcon"],
                        ]);
                      }
                    }
                  };
                  each1(x, pl, "13", x.c.getActionRows?.());
                  slot(x, pl, "default", undefined, 1);
                },
              );
              hide(x, [
                ["div", "title"],
                ["div", "separator"],
                ["div", "item"],
                ["span", "itemIcon"],
                ["a", "item"],
                ["span", "itemIndicator"],
                ["span", "itemIcon"],
                ["span", "itemIcon"],
                ["div", "item"],
                ["span", "itemIndicator"],
                ["span", "itemIcon"],
                ["span", "itemIcon"],
              ]);
            } else {
              if (x.p("title") !== undefined) {
                el(
                  x,
                  pl,
                  "63",
                  { m: ["div", "title"] },
                  (node: Element) => {
                    w(x, node, x.c.getTitleProps?.(), [
                      "wui-menu__title",
                      x.p("wholeTitle") ? "wui-menu__title--whole" : undefined,
                    ]);
                  },
                  (pl: Place) => {
                    text(x, pl, "64", x.p("title"));
                  },
                );
              } else {
                hide(x, [["div", "title"]]);
              }
              const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                for (const v of list(of)) {
                  const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["row", v]]));
                  const k2 = JSON.stringify((it(x2, "row") as unknown as Dyn)?.key);
                  if ((it(x2, "row") as unknown as Dyn)?.parted) {
                    el(x2, pl, `${k}.${k2}.67`, { m: ["div", "separator"] }, (node: Element) => {
                      w(x2, node, x2.c.getSeparatorProps?.(), ["wui-menu__separator"]);
                    });
                  } else {
                    hide(x2, [["div", "separator"]]);
                  }
                  if (((it(x2, "row") as unknown as Dyn)?.kind as unknown) === "back") {
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.69`,
                      { m: ["div", "item"], q: [["span", "itemIcon"]] },
                      (node: Element) => {
                        w(x2, node, x2.c.getActionRowProps?.(it(x2, "row")), [
                          "wui-menu__item",
                          "wui-menu__back",
                        ]);
                      },
                      (pl: Place) => {
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.70`,
                          { m: ["span", "itemIcon"] },
                          (node: Element) => {
                            w(x2, node, x2.c.getItemIconProps?.(), ["wui-menu__icon"]);
                          },
                          (pl: Place) => {
                            advance(
                              pl,
                              make(x2, pl, `${k}.${k2}.71`, () =>
                                chevronLeftIcon(x2.s.h.ownerDocument),
                              ),
                            );
                          },
                        );
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.72`,
                          { m: ["span"] },
                          (node: Element) => {
                            w(x2, node, undefined, ["wui-sr-only"]);
                          },
                          (pl: Place) => {
                            text(x2, pl, `${k}.${k2}.73`, drawerStrings.back);
                          },
                        );
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.74`,
                          { m: ["span"] },
                          (node: Element) => {
                            w(x2, node, undefined, ["wui-menu__label"]);
                          },
                          (pl: Place) => {
                            text(x2, pl, `${k}.${k2}.75`, (it(x2, "row") as unknown as Dyn)?.label);
                          },
                        );
                      },
                    );
                  } else {
                    hide(x2, [
                      ["div", "item"],
                      ["span", "itemIcon"],
                    ]);
                  }
                  if (((it(x2, "row") as unknown as Dyn)?.kind as unknown) === "loading") {
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.77`,
                      { m: ["div"] },
                      (node: Element) => {
                        w(x2, node, undefined, ["wui-menu__loading"], { a: { role: "status" } });
                      },
                      (pl: Place) => {
                        text(x2, pl, `${k}.${k2}.78`, (it(x2, "row") as unknown as Dyn)?.label);
                      },
                    );
                  } else {
                  }
                  if (((it(x2, "row") as unknown as Dyn)?.kind as unknown) === "link") {
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.80`,
                      {
                        m: ["a", "item"],
                        q: [
                          ["span", "itemIndicator"],
                          ["span", "itemIcon"],
                          ["span", "itemIcon"],
                        ],
                      },
                      (node: Element) => {
                        w(x2, node, x2.c.getActionRowProps?.(it(x2, "row")), [
                          "wui-menu__item",
                          (((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)
                            ?.color as unknown) === "destructive"
                            ? "wui-menu__item--destructive"
                            : undefined,
                        ]);
                      },
                      (pl: Place) => {
                        if (
                          ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.checked !==
                          undefined
                        ) {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.82`,
                            { m: ["span", "itemIndicator"] },
                            (node: Element) => {
                              w(
                                x2,
                                node,
                                x2.c.getItemIndicatorProps?.(
                                  ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                    ?.checked,
                                ),
                                ["wui-menu__indicator"],
                              );
                            },
                            (pl: Place) => {
                              if (
                                ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                  ?.checked
                              ) {
                                advance(
                                  pl,
                                  make(x2, pl, `${k}.${k2}.84`, () =>
                                    checkIcon(x2.s.h.ownerDocument),
                                  ),
                                );
                              } else {
                              }
                            },
                          );
                        } else {
                          hide(x2, [["span", "itemIndicator"]]);
                        }
                        if (
                          ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.icon !==
                          undefined
                        ) {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.86`,
                            { m: ["span", "itemIcon"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemIconProps?.(), ["wui-menu__icon"]);
                            },
                            (pl: Place) => {
                              text(
                                x2,
                                pl,
                                `${k}.${k2}.87`,
                                ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.icon,
                              );
                            },
                          );
                        } else {
                          hide(x2, [["span", "itemIcon"]]);
                        }
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.88`,
                          { m: ["span"] },
                          (node: Element) => {
                            w(x2, node, undefined, ["wui-menu__label"]);
                          },
                          (pl: Place) => {
                            text(x2, pl, `${k}.${k2}.89`, (it(x2, "row") as unknown as Dyn)?.label);
                            if ((it(x2, "row") as unknown as Dyn)?.help !== undefined) {
                              el(
                                x2,
                                pl,
                                `${k}.${k2}.91`,
                                { m: ["span"] },
                                (node: Element) => {
                                  w(x2, node, undefined, ["wui-menu__description"]);
                                },
                                (pl: Place) => {
                                  text(
                                    x2,
                                    pl,
                                    `${k}.${k2}.92`,
                                    (it(x2, "row") as unknown as Dyn)?.help,
                                  );
                                },
                              );
                            } else {
                            }
                          },
                        );
                        if ((it(x2, "row") as unknown as Dyn)?.external) {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.94`,
                            { m: ["span", "itemIcon"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemIconProps?.(), ["wui-menu__next"]);
                            },
                            (pl: Place) => {
                              lit(x2, pl, `${k}.${k2}.95`, "↗");
                            },
                          );
                        } else {
                          hide(x2, [["span", "itemIcon"]]);
                        }
                      },
                    );
                  } else {
                    hide(x2, [
                      ["a", "item"],
                      ["span", "itemIndicator"],
                      ["span", "itemIcon"],
                      ["span", "itemIcon"],
                    ]);
                  }
                  if (((it(x2, "row") as unknown as Dyn)?.kind as unknown) === "action") {
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.97`,
                      {
                        m: ["div", "item"],
                        q: [
                          ["span", "itemIndicator"],
                          ["span", "itemIcon"],
                          ["span", "itemIcon"],
                        ],
                      },
                      (node: Element) => {
                        w(x2, node, x2.c.getActionRowProps?.(it(x2, "row")), [
                          "wui-menu__item",
                          (((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)
                            ?.color as unknown) === "destructive"
                            ? "wui-menu__item--destructive"
                            : undefined,
                        ]);
                      },
                      (pl: Place) => {
                        if (
                          ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.checked !==
                          undefined
                        ) {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.99`,
                            { m: ["span", "itemIndicator"] },
                            (node: Element) => {
                              w(
                                x2,
                                node,
                                x2.c.getItemIndicatorProps?.(
                                  ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                    ?.checked,
                                ),
                                ["wui-menu__indicator"],
                              );
                            },
                            (pl: Place) => {
                              if (
                                ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)
                                  ?.checked
                              ) {
                                advance(
                                  pl,
                                  make(x2, pl, `${k}.${k2}.101`, () =>
                                    checkIcon(x2.s.h.ownerDocument),
                                  ),
                                );
                              } else {
                              }
                            },
                          );
                        } else {
                          hide(x2, [["span", "itemIndicator"]]);
                        }
                        if (
                          ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.icon !==
                          undefined
                        ) {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.103`,
                            { m: ["span", "itemIcon"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemIconProps?.(), ["wui-menu__icon"]);
                            },
                            (pl: Place) => {
                              text(
                                x2,
                                pl,
                                `${k}.${k2}.104`,
                                ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.icon,
                              );
                            },
                          );
                        } else {
                          hide(x2, [["span", "itemIcon"]]);
                        }
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.105`,
                          { m: ["span"] },
                          (node: Element) => {
                            w(x2, node, undefined, ["wui-menu__label"]);
                          },
                          (pl: Place) => {
                            text(
                              x2,
                              pl,
                              `${k}.${k2}.106`,
                              (it(x2, "row") as unknown as Dyn)?.label,
                            );
                            if ((it(x2, "row") as unknown as Dyn)?.help !== undefined) {
                              el(
                                x2,
                                pl,
                                `${k}.${k2}.108`,
                                { m: ["span"] },
                                (node: Element) => {
                                  w(x2, node, undefined, ["wui-menu__description"]);
                                },
                                (pl: Place) => {
                                  text(
                                    x2,
                                    pl,
                                    `${k}.${k2}.109`,
                                    (it(x2, "row") as unknown as Dyn)?.help,
                                  );
                                },
                              );
                            } else {
                            }
                          },
                        );
                        if (
                          ((it(x2, "row") as unknown as Dyn)?.action as unknown as Dyn)?.actions !==
                          undefined
                        ) {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.111`,
                            { m: ["span", "itemIcon"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemIconProps?.(), [
                                "wui-menu__icon",
                                "wui-menu__next",
                              ]);
                            },
                            (pl: Place) => {
                              advance(
                                pl,
                                make(x2, pl, `${k}.${k2}.112`, () =>
                                  chevronLeftIcon(x2.s.h.ownerDocument),
                                ),
                              );
                            },
                          );
                        } else {
                          hide(x2, [["span", "itemIcon"]]);
                        }
                      },
                    );
                  } else {
                    hide(x2, [
                      ["div", "item"],
                      ["span", "itemIndicator"],
                      ["span", "itemIcon"],
                      ["span", "itemIcon"],
                    ]);
                  }
                }
              };
              each2(x, pl, "65", x.c.getActionRows?.());
              slot(x, pl, "default", undefined, 1);
              hide(x, [
                ["div", "sheet"],
                ["div", "title"],
                ["div", "separator"],
                ["div", "item"],
                ["span", "itemIcon"],
                ["a", "item"],
                ["span", "itemIndicator"],
                ["span", "itemIcon"],
                ["span", "itemIcon"],
                ["div", "item"],
                ["span", "itemIndicator"],
                ["span", "itemIcon"],
                ["span", "itemIcon"],
              ]);
            }
          },
        );
      },
      p: {
        narrow: [2, "popover"],
        title: [2, undefined, ["div", "title"]],
        wholeTitle: [1, false],
        to: [2, "body"],
        inline: [1, false],
      },
      rf: [
        ["content", 0],
        ["sheet", ["div", "sheet"]],
      ],
      b: [
        [
          layer,
          {
            an: (x: X) => (x.c.openedFromContext?.() ? x.ref("contextTrigger") : x.ref("trigger")),
            sf: (x: X) => x.s.p(x.s.r, "side"),
            af: (x: X) => x.s.p(x.s.r, "align"),
            ff: (x: X) => x.s.p(x.s.r, "offset"),
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
            f: {
              e: false,
              b: (x: X) => (x.c.openedFromContext?.() ? undefined : x.ref("trigger")),
              w: 1,
            },
          },
        ],
        [
          focus,
          {
            tf: (x: X) => (x.c.openedFromContext?.() ? undefined : x.ref("trigger")),
            h: '[data-wui-component="menu"][data-part="item"][data-highlighted]',
          },
        ],
        [outsidePress, { i: () => [], k: "interact-outside" }],
        [
          effects,
          [
            { r: (x: X) => x.c.isOpen?.(), run: (x: X) => x.so("opened", true) },
            { r: (x: X) => x.c.isOpen?.(), run: (x: X) => x.c.startOver?.() },
            { f: (x: X) => x.c.getStepKey?.(), run: (x: X) => x.c.enterStep?.(x.n.o) },
            {
              w: (x: X) =>
                (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()) &&
                !x.c.isOpen?.() &&
                !((x.p("narrow") as unknown) === "sheet"),
              run: (x: X) => afterExit(x.n.o as never, (() => x.so("opened", false)) as never),
            },
            {
              w: (x: X) => x.c.isOpen?.() && (x.p("narrow") as unknown) === "sheet",
              run: (x: X) => x.c.holdSheet?.(x.ref("sheet")),
            },
          ],
        ],
        [checks, { c: { overlay: ["Menu"] } }],
      ],
      when: (x: X) =>
        x.c.isOpen?.() || (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()),
      sl: {
        default: [
          ["div", "sheet"],
          ["div", "content", 1],
        ],
      },
      pe: [
        ["div", "sheet"],
        ["div", "title"],
        ["div", "separator"],
        ["div", "item"],
        ["span", "itemIcon"],
        ["a", "item"],
        ["span", "itemIndicator"],
        ["span", "itemIcon"],
        ["span", "itemIcon"],
        ["div", "item"],
        ["span", "itemIndicator"],
        ["span", "itemIcon"],
        ["span", "itemIcon"],
        ["div", "title"],
        ["div", "separator"],
        ["div", "item"],
        ["span", "itemIcon"],
        ["a", "item"],
        ["span", "itemIndicator"],
        ["span", "itemIcon"],
        ["span", "itemIcon"],
        ["div", "item"],
        ["span", "itemIndicator"],
        ["span", "itemIcon"],
        ["span", "itemIcon"],
      ],
    },
    item: {
      n: "MenuItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "114",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getItemProps?.(x.n.i, {
                disabled: x.p("disabled"),
                dim: x.p("dim"),
                closeOnSelect: x.p("closeOnSelect"),
                onSelect: (d?: unknown) => x.emit("select", d),
              }),
              [
                "wui-menu__item",
                ({ destructive: "wui-menu__item--destructive" } as Record<string, string>)[
                  String(x.p("color") ?? "default")
                ],
              ],
            );
          },
          (pl: Place) => {
            if (slotted(x, "icon")) {
              el(
                x,
                pl,
                "116",
                { m: ["span", "itemIcon"], sl: ["icon"] },
                (node: Element) => {
                  w(x, node, x.c.getItemIconProps?.(), ["wui-menu__icon"]);
                },
                (pl: Place) => {
                  slot(x, pl, "icon");
                },
              );
            } else {
              hide(x, [["span", "itemIcon"]]);
            }
            if (
              slotted(x, "icon") ||
              x.p("description") !== undefined ||
              x.p("shortcut") !== undefined
            ) {
              el(
                x,
                pl,
                "119",
                { m: ["span"], sl: ["default"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-menu__label"]);
                },
                (pl: Place) => {
                  slot(x, pl, "default", undefined, 1);
                  if (x.p("description") !== undefined) {
                    el(
                      x,
                      pl,
                      "122",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-menu__description"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "123", x.p("description"));
                      },
                    );
                  } else {
                  }
                },
              );
              if (x.p("shortcut") !== undefined) {
                el(
                  x,
                  pl,
                  "125",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-menu__shortcut"]);
                  },
                  (pl: Place) => {
                    if (isShortcutDefinition(x.p("shortcut") as never)) {
                      el(
                        x,
                        pl,
                        "127",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "128",
                            (
                              formatShortcut(
                                x.p("shortcut") as never,
                                platform() as never,
                                kbdStrings as never,
                                formatFor(locale(x.s.h)) as never,
                              ) as unknown as Dyn
                            )?.text,
                          );
                        },
                      );
                      el(
                        x,
                        pl,
                        "129",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "130",
                            (
                              formatShortcut(
                                x.p("shortcut") as never,
                                platform() as never,
                                kbdStrings as never,
                                formatFor(locale(x.s.h)) as never,
                              ) as unknown as Dyn
                            )?.label,
                          );
                        },
                      );
                    } else {
                      text(x, pl, "131", x.p("shortcut"));
                    }
                  },
                );
              } else {
              }
            } else {
              slot(x, pl, "default", undefined, 1);
            }
          },
        );
      },
      p: {
        disabled: [1, false],
        dim: [1, false],
        description: [2],
        closeOnSelect: [1, true],
        shortcut: [2],
        color: [2, "default"],
      },
      b: [[checks, { c: { name: "MenuItem", visible: "MenuItem" } }]],
      sl: {
        icon: [
          ["span", "itemIcon"],
          ["div", "item", 1],
        ],
        default: [["div", "item", 1]],
      },
      pe: [["span", "itemIcon"]],
    },
    "checkbox-item": {
      n: "MenuCheckboxItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "133",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getItemProps?.(x.n.i, {
                type: "checkbox",
                checked: lv(x.s, x.n, "checked"),
                disabled: x.p("disabled"),
                closeOnSelect: x.p("closeOnSelect"),
                onSelect: (d?: unknown) => x.emit("select", d),
                onCheckedChange: (v: unknown) => ch(x.s, x.n, "checked", v),
              }),
              ["wui-menu__item"],
            );
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "134",
              { m: ["span", "itemIndicator"] },
              (node: Element) => {
                w(x, node, x.c.getItemIndicatorProps?.(lv(x.s, x.n, "checked")), [
                  "wui-menu__indicator",
                ]);
              },
              (pl: Place) => {
                if (lv(x.s, x.n, "checked")) {
                  advance(
                    pl,
                    make(x, pl, "136", () => checkIcon(x.s.h.ownerDocument)),
                  );
                } else {
                }
              },
            );
            if (x.p("shortcut") !== undefined) {
              el(
                x,
                pl,
                "138",
                { m: ["span"], sl: ["default"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-menu__label"]);
                },
                (pl: Place) => {
                  slot(x, pl, "default", undefined, 1);
                },
              );
              if (x.p("shortcut") !== undefined) {
                el(
                  x,
                  pl,
                  "141",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-menu__shortcut"]);
                  },
                  (pl: Place) => {
                    if (isShortcutDefinition(x.p("shortcut") as never)) {
                      el(
                        x,
                        pl,
                        "143",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "144",
                            (
                              formatShortcut(
                                x.p("shortcut") as never,
                                platform() as never,
                                kbdStrings as never,
                                formatFor(locale(x.s.h)) as never,
                              ) as unknown as Dyn
                            )?.text,
                          );
                        },
                      );
                      el(
                        x,
                        pl,
                        "145",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "146",
                            (
                              formatShortcut(
                                x.p("shortcut") as never,
                                platform() as never,
                                kbdStrings as never,
                                formatFor(locale(x.s.h)) as never,
                              ) as unknown as Dyn
                            )?.label,
                          );
                        },
                      );
                    } else {
                      text(x, pl, "147", x.p("shortcut"));
                    }
                  },
                );
              } else {
              }
            } else {
              slot(x, pl, "default", undefined, 1);
            }
          },
        );
      },
      p: {
        disabled: [1, false],
        closeOnSelect: [1, true],
        shortcut: [2],
        defaultChecked: [1, false, undefined, "checked"],
      },
      lm: { checked: ["checked-change", "defaultChecked"] },
      b: [[checks, { c: { name: "MenuCheckboxItem", visible: "MenuCheckboxItem" } }]],
      sl: { default: [["div", "item", 1]] },
      pe: [["span", "itemIndicator"]],
    },
    "radio-item": {
      n: "MenuRadioItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "149",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getItemProps?.(x.n.i, {
                type: "radio",
                checked: x.p("checked"),
                disabled: x.p("disabled"),
                closeOnSelect: x.p("closeOnSelect"),
                onSelect: () => x.emit("select", x.p("value")),
              }),
              ["wui-menu__item"],
            );
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "150",
              { m: ["span", "itemIndicator"] },
              (node: Element) => {
                w(x, node, x.c.getItemIndicatorProps?.(x.p("checked")), ["wui-menu__indicator"]);
              },
              (pl: Place) => {
                if (x.p("checked")) {
                  lit(x, pl, "152", "●");
                } else {
                }
              },
            );
            el(
              x,
              pl,
              "153",
              { m: ["span"], sl: ["default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-menu__label"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
            if (x.p("shortcut") !== undefined) {
              el(
                x,
                pl,
                "156",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-menu__shortcut"]);
                },
                (pl: Place) => {
                  if (isShortcutDefinition(x.p("shortcut") as never)) {
                    el(
                      x,
                      pl,
                      "158",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "159",
                          (
                            formatShortcut(
                              x.p("shortcut") as never,
                              platform() as never,
                              kbdStrings as never,
                              formatFor(locale(x.s.h)) as never,
                            ) as unknown as Dyn
                          )?.text,
                        );
                      },
                    );
                    el(
                      x,
                      pl,
                      "160",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "161",
                          (
                            formatShortcut(
                              x.p("shortcut") as never,
                              platform() as never,
                              kbdStrings as never,
                              formatFor(locale(x.s.h)) as never,
                            ) as unknown as Dyn
                          )?.label,
                        );
                      },
                    );
                  } else {
                    text(x, pl, "162", x.p("shortcut"));
                  }
                },
              );
            } else {
            }
          },
        );
      },
      p: {
        disabled: [1, false],
        shortcut: [2],
        value: [2],
        checked: [1, false],
        closeOnSelect: [1, true],
      },
      b: [
        [checks, { c: { name: "MenuRadioItem", visible: "MenuRadioItem" } }],
        [unique, ["Menu", "MenuRadioItem"]],
      ],
      sl: { default: [["div", "item", 1]] },
      pe: [["span", "itemIndicator"]],
    },
    group: {
      n: "MenuGroup",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "163",
          { m: ["div", "group", 1] },
          (node: Element) => {
            w(x, node, x.c.getGroupProps?.(x.n.v.has("key") ? x.n.v.get("key") : pid(x)), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      pv: ["key"],
      ov: { key: (x: X) => (x.n.v.has("key") ? x.n.v.get("key") : pid(x)) },
      sl: { default: [["div", "group", 1]] },
    },
    label: {
      n: "MenuLabel",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "165",
          { m: ["div", "label", 1] },
          (node: Element) => {
            w(x, node, x.c.getLabelProps?.(it(x, "key")), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      w: "MenuGroup",
      sl: { default: [["div", "label", 1]] },
    },
    separator: {
      n: "MenuSeparator",
      r: (x: X, pl: Place) => {
        el(x, pl, "167", { m: ["div", "separator", 1] }, (node: Element) => {
          w(x, node, x.c.getSeparatorProps?.(), ["wui-menu__separator"]);
        });
      },
    },
  },
  k: [
    "checkbox-item",
    "content",
    "contextTrigger",
    "group",
    "item",
    "itemIcon",
    "itemIndicator",
    "label",
    "radio-item",
    "separator",
    "sheet",
    "title",
    "trigger",
  ],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createMenuController({
      id: x.s.id(),
      moreAfter: () => x.p("moreAfter"),
      actions: () => x.p("actions"),
      onAction: (d?: unknown) => x.emit("action", d),
      step: () => x.p("step"),
      onStepChange: (d?: unknown) => x.emit("stepChange", d),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      highlightOnOpen: "first",
      triggerAction: "open",
      closedContent: "unmounted",
      locale: () => locale(x.s.h),
      strings: () => menuStrings,
    } as never),
  pre: (s: State) => {
    collect(s, "MenuContent", {
      p: ["MenuItem", "MenuCheckboxItem", "MenuRadioItem"],
      i: "setItems",
      b: "index",
    });
  },
  pd: discover,
  cb: binding,
};

/**
 * `<wui-menu>`: Menu, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiMenuElement extends WuiElement<WuiMenuEventMap> {
  static override readonly family: Family = family;

  /**
   * How many rows a list of `actions` shows at most: of a longer one the last row is a step that
   * holds the rest. Those that delete something stand last then.
   */
  declare moreAfter: number | undefined;

  /** What it offers, as data, in place of items written in it. */
  declare actions: readonly MenuAction<string>[] | undefined;

  /** The step it is at, for an owner that holds it: the ids gone into, outermost first. */
  declare step: readonly string[] | undefined;

  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  declare side: "top" | "bottom" | "start" | "end" | "left" | "right";

  /** Where it lines up along that side. */
  declare align: "start" | "center" | "end";

  /** The gap between the trigger and it, in pixels. */
  declare offset: number;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (whether it starts open, while no owner holds its state).
   */
  declare open: boolean;
}

/** Registers `<wui-menu>`; safe to call more than once. */
export function defineMenu(): void {
  define("wui-menu", WuiMenuElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-menu": WuiMenuElement;
  }
}
