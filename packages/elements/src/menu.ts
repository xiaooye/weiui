// Generated from packages/core/src/blueprint/components/menu.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 06854008dfd795c1
import {
  afterExit,
  formatFor,
  formatShortcut,
  isShortcutDefinition,
  kbdStrings,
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
import { checkIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, lv, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { pid } from "./runtime/pid.js";
import { locale, platform } from "./runtime/provided.js";
import { advance, el, hide, lit, make, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-menu>` and its parts dispatch. */
export interface WuiMenuEventMap extends Omit<HTMLElementEventMap, "select"> {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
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
                { m: ["div", "sheet"], q: [["div", "title"]], sl: ["default"], r: "sheet" },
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
                        w(x, node, x.c.getTitleProps?.(), ["wui-menu__title"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "12", x.p("title"));
                      },
                    );
                  } else {
                    hide(x, [["div", "title"]]);
                  }
                  slot(x, pl, "default", undefined, 1);
                },
              );
              hide(x, [["div", "title"]]);
            } else {
              if (x.p("title") !== undefined) {
                el(
                  x,
                  pl,
                  "15",
                  { m: ["div", "title"] },
                  (node: Element) => {
                    w(x, node, x.c.getTitleProps?.(), ["wui-menu__title"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "16", x.p("title"));
                  },
                );
              } else {
                hide(x, [["div", "title"]]);
              }
              slot(x, pl, "default", undefined, 1);
              hide(x, [
                ["div", "sheet"],
                ["div", "title"],
              ]);
            }
          },
        );
      },
      p: {
        narrow: [2, "popover"],
        title: [2, undefined, ["div", "title"]],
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
        ["div", "title"],
      ],
    },
    item: {
      n: "MenuItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "18",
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
                "20",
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
                "23",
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
                      "26",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-menu__description"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "27", x.p("description"));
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
                  "29",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-menu__shortcut"]);
                  },
                  (pl: Place) => {
                    if (isShortcutDefinition(x.p("shortcut") as never)) {
                      el(
                        x,
                        pl,
                        "31",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "32",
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
                        "33",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "34",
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
                      text(x, pl, "35", x.p("shortcut"));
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
          "37",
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
              "38",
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
                    make(x, pl, "40", () => checkIcon(x.s.h.ownerDocument)),
                  );
                } else {
                }
              },
            );
            if (x.p("shortcut") !== undefined) {
              el(
                x,
                pl,
                "42",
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
                  "45",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-menu__shortcut"]);
                  },
                  (pl: Place) => {
                    if (isShortcutDefinition(x.p("shortcut") as never)) {
                      el(
                        x,
                        pl,
                        "47",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "48",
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
                        "49",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "50",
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
                      text(x, pl, "51", x.p("shortcut"));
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
          "53",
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
              "54",
              { m: ["span", "itemIndicator"] },
              (node: Element) => {
                w(x, node, x.c.getItemIndicatorProps?.(x.p("checked")), ["wui-menu__indicator"]);
              },
              (pl: Place) => {
                if (x.p("checked")) {
                  lit(x, pl, "56", "●");
                } else {
                }
              },
            );
            el(
              x,
              pl,
              "57",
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
                "60",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-menu__shortcut"]);
                },
                (pl: Place) => {
                  if (isShortcutDefinition(x.p("shortcut") as never)) {
                    el(
                      x,
                      pl,
                      "62",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "63",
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
                      "64",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "65",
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
                    text(x, pl, "66", x.p("shortcut"));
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
          "67",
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
          "69",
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
        el(x, pl, "71", { m: ["div", "separator", 1] }, (node: Element) => {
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
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      highlightOnOpen: "first",
      triggerAction: "open",
      closedContent: "unmounted",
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
