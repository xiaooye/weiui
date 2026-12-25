// Generated from packages/core/src/blueprint/components/app-shell.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c4e5c8931f8f67f6
import {
  type AppShellBreakpoints,
  type AppShellLayout,
  type AppShellWidths,
  appShellStrings,
  isExternalHref,
} from "@weiui/core";
import { createAppShellController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { chevronLeftIcon, chevronUpIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { pid } from "./runtime/pid.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, lit, make, slot, slotted, text, unslot } from "./runtime/render.js";

/** The events `<wui-app-shell>` and its parts dispatch. */
export interface WuiAppShellEventMap extends Omit<HTMLElementEventMap, "select"> {
  /**
   * `onLayoutChange` as an event, for a page that sets no property: dispatched on its element
   * each time AppShell hands a layout over, before the `onLayoutChange` set (if any) is called,
   * with the layout as the detail; it bubbles.
   */
  "layout-change": CustomEvent<{ layout: AppShellLayout }>;
  /**
   * AppShellIndexItem's `select`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  select: CustomEvent<unknown>;
  /**
   * AppShellDock's `expand`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  expand: CustomEvent<unknown>;
  /**
   * AppShellIndexItem's `action`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  action: CustomEvent<unknown>;
  /**
   * AppShellPane's `back`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  back: CustomEvent<unknown>;
  /**
   * AppShellDock's `pull`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  pull: CustomEvent<unknown>;
}

/** AppShell's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "app-shell",
  root: {
    n: "AppShell",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-app-shell"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["a", "skip"] },
            (node: Element) => {
              w(x, node, x.c.getSkipProps?.(), ["wui-app-shell__skip"]);
            },
            (pl: Place) => {
              text(x, pl, "3", x.c.getSkipLabel?.());
            },
          );
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      solo: [1, false],
      breakpoints: [16],
      widthSteps: [16],
      hysteresis: [4, 24],
      hideOnScroll: [16],
      keyboard: [2, "cover"],
      skipLabel: [2],
      onLayoutChange: [16],
    },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.connect?.(x.n.o) },
          { f: (x: X) => x.c.getRules?.(), run: (x: X) => x.c.refresh?.() },
        ],
      ],
    ],
    sl: { default: [["div", "root", 1]] },
    pe: [["a", "skip"]],
  },
  parts: {
    nav: {
      n: "AppShellNav",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "5",
          { m: ["nav", "nav", 1] },
          (node: Element) => {
            w(x, node, x.c.getNavProps?.(), ["wui-app-shell__nav"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "6",
              { m: ["div", "navItems"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getNavItemsProps?.(), ["wui-app-shell__nav-items"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
            if (slotted(x, "pinned")) {
              el(
                x,
                pl,
                "9",
                { m: ["div", "navPinned"], sl: ["pinned"] },
                (node: Element) => {
                  w(x, node, x.c.getNavPinnedProps?.(), ["wui-app-shell__nav-pinned"]);
                },
                (pl: Place) => {
                  slot(x, pl, "pinned");
                },
              );
            } else {
              hide(x, [["div", "navPinned"]]);
            }
          },
        );
      },
      rf: [["nav", 0]],
      b: [[effects, [{ w: () => true, run: (x: X) => x.c.placeNav?.(x.n.o) }]]],
      sl: {
        default: [
          ["div", "navItems"],
          ["nav", "nav", 1],
        ],
        pinned: [
          ["div", "navPinned"],
          ["nav", "nav", 1],
        ],
      },
      pe: [
        ["div", "navItems"],
        ["div", "navPinned"],
      ],
    },
    navItem: {
      n: "AppShellNavItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "11",
          { m: ["div", "navItem", 1] },
          (node: Element) => {
            w(x, node, x.c.getNavItemProps?.({ value: x.p("value") ?? x.p("label") }), [
              "wui-app-shell__nav-item",
              x.p("separated") ? "wui-app-shell__nav-item--separated" : undefined,
              slotted(x, "picture") ? "wui-app-shell__nav-item--picture" : undefined,
            ]);
          },
          (pl: Place) => {
            if (x.p("href") !== undefined) {
              el(
                x,
                pl,
                "13",
                { m: ["a", "navLink"], sl: ["picture", "icon"] },
                (node: Element) => {
                  w(
                    x,
                    node,
                    x.c.getNavLinkProps?.({
                      href: x.p("href"),
                      current: x.p("current"),
                      onSelect: ls(x, "select")
                        ? () => x.emit("select", x.p("value") ?? x.p("label"))
                        : undefined,
                    }),
                    ["wui-app-shell__nav-link"],
                  );
                },
                (pl: Place) => {
                  if (slotted(x, "picture")) {
                    el(
                      x,
                      pl,
                      "15",
                      { m: ["span"], sl: ["picture"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__nav-picture"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        slot(x, pl, "picture");
                        if (x.p("dot")) {
                          el(x, pl, "18", { m: ["span"] }, (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-dot"]);
                          });
                        } else {
                        }
                      },
                    );
                  } else {
                    el(
                      x,
                      pl,
                      "19",
                      { m: ["span"], sl: ["icon"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__nav-icon"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        slot(x, pl, "icon");
                        if (x.p("dot")) {
                          el(x, pl, "22", { m: ["span"] }, (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-dot"]);
                          });
                        } else {
                        }
                      },
                    );
                  }
                  el(
                    x,
                    pl,
                    "23",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-app-shell__nav-label"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "24",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-app-shell__nav-name"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "25", x.p("label"));
                        },
                      );
                      if (x.c.getBadge?.(x.p("badge")) !== undefined) {
                        lit(x, pl, "27", " ");
                        el(
                          x,
                          pl,
                          "28",
                          { m: ["span"] },
                          (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-badge"]);
                          },
                          (pl: Place) => {
                            text(x, pl, "29", x.c.getBadge?.(x.p("badge")));
                          },
                        );
                      } else {
                      }
                      if (isExternalHref(x.p("href") as never)) {
                        el(
                          x,
                          pl,
                          "31",
                          { m: ["span"] },
                          (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-away"], {
                              a: { "aria-hidden": "true" },
                            });
                          },
                          (pl: Place) => {
                            lit(x, pl, "32", "↗");
                          },
                        );
                      } else {
                      }
                    },
                  );
                  if (x.p("note") !== undefined) {
                    el(
                      x,
                      pl,
                      "34",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__nav-note"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "35", x.p("note"));
                      },
                    );
                  } else {
                  }
                },
              );
              hide(x, [["button", "navLink"]]);
            } else {
              el(
                x,
                pl,
                "36",
                { m: ["button", "navLink"], sl: ["picture", "icon"] },
                (node: Element) => {
                  w(
                    x,
                    node,
                    x.c.getNavLinkProps?.({
                      href: x.p("href"),
                      current: x.p("current"),
                      onSelect: ls(x, "select")
                        ? () => x.emit("select", x.p("value") ?? x.p("label"))
                        : undefined,
                    }),
                    ["wui-app-shell__nav-link"],
                  );
                },
                (pl: Place) => {
                  if (slotted(x, "picture")) {
                    el(
                      x,
                      pl,
                      "38",
                      { m: ["span"], sl: ["picture"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__nav-picture"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        slot(x, pl, "picture");
                        if (x.p("dot")) {
                          el(x, pl, "41", { m: ["span"] }, (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-dot"]);
                          });
                        } else {
                        }
                      },
                    );
                  } else {
                    el(
                      x,
                      pl,
                      "42",
                      { m: ["span"], sl: ["icon"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__nav-icon"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        slot(x, pl, "icon");
                        if (x.p("dot")) {
                          el(x, pl, "45", { m: ["span"] }, (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-dot"]);
                          });
                        } else {
                        }
                      },
                    );
                  }
                  el(
                    x,
                    pl,
                    "46",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-app-shell__nav-label"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "47",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-app-shell__nav-name"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "48", x.p("label"));
                        },
                      );
                      if (x.c.getBadge?.(x.p("badge")) !== undefined) {
                        lit(x, pl, "50", " ");
                        el(
                          x,
                          pl,
                          "51",
                          { m: ["span"] },
                          (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-badge"]);
                          },
                          (pl: Place) => {
                            text(x, pl, "52", x.c.getBadge?.(x.p("badge")));
                          },
                        );
                      } else {
                      }
                      if (isExternalHref(x.p("href") as never)) {
                        el(
                          x,
                          pl,
                          "54",
                          { m: ["span"] },
                          (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__nav-away"], {
                              a: { "aria-hidden": "true" },
                            });
                          },
                          (pl: Place) => {
                            lit(x, pl, "55", "↗");
                          },
                        );
                      } else {
                      }
                    },
                  );
                  if (x.p("note") !== undefined) {
                    el(
                      x,
                      pl,
                      "57",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__nav-note"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "58", x.p("note"));
                      },
                    );
                  } else {
                  }
                },
              );
              hide(x, [["a", "navLink"]]);
            }
          },
        );
      },
      p: {
        value: [2],
        label: [2],
        note: [2],
        badge: [4],
        dot: [1, false],
        href: [2],
        current: [1, false],
        separated: [1, false],
      },
      sl: {
        picture: [
          ["a", "navLink"],
          ["div", "navItem", 1],
        ],
        icon: [
          ["a", "navLink"],
          ["div", "navItem", 1],
        ],
      },
      pe: [
        ["a", "navLink"],
        ["button", "navLink"],
      ],
    },
    bar: {
      n: "AppShellBar",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "59",
          { m: ["header", "bar", 1] },
          (node: Element) => {
            w(x, node, x.c.getBarProps?.(), ["wui-app-shell__bar"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["bar", 0]],
      b: [[effects, [{ w: () => true, run: (x: X) => x.c.placeBar?.(x.n.o) }]]],
      sl: { default: [["header", "bar", 1]] },
    },
    index: {
      n: "AppShellIndex",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "61",
          { m: ["nav", "index", 1] },
          (node: Element) => {
            w(x, node, x.c.getIndexProps?.(x.p("presentation")), ["wui-app-shell__index"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "62",
              { m: ["div", "indexList"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getIndexListProps?.(), ["wui-app-shell__index-list"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
            if (ls(x, "expand")) {
              el(
                x,
                pl,
                "65",
                { m: ["button", "indexExpand"] },
                (node: Element) => {
                  w(
                    x,
                    node,
                    x.c.getIndexExpandProps?.(x.p("expandLabel")),
                    ["wui-app-shell__index-expand"],
                    { on: { click: () => x.emit("expand") } },
                  );
                },
                (pl: Place) => {
                  advance(
                    pl,
                    make(x, pl, "66", () => chevronUpIcon(x.s.h.ownerDocument)),
                  );
                },
              );
            } else {
              hide(x, [["button", "indexExpand"]]);
            }
            if (slotted(x, "end")) {
              el(
                x,
                pl,
                "68",
                { m: ["div", "indexEnd"], sl: ["end"] },
                (node: Element) => {
                  w(x, node, x.c.getIndexEndProps?.(), ["wui-app-shell__index-end"]);
                },
                (pl: Place) => {
                  slot(x, pl, "end");
                },
              );
            } else {
              hide(x, [["div", "indexEnd"]]);
            }
          },
        );
      },
      p: { presentation: [2, "auto"], expandLabel: [2] },
      pv: ["presentation"],
      rf: [["index", 0]],
      b: [
        [
          effects,
          [
            {
              f: (x: X) => x.p("presentation"),
              run: (x: X) => x.c.placeIndex?.(x.n.o, x.p("presentation")),
            },
          ],
        ],
      ],
      sl: {
        default: [
          ["div", "indexList"],
          ["nav", "index", 1],
        ],
        end: [
          ["div", "indexEnd"],
          ["nav", "index", 1],
        ],
      },
      pe: [
        ["div", "indexList"],
        ["button", "indexExpand"],
        ["div", "indexEnd"],
      ],
    },
    indexGroup: {
      n: "AppShellIndexGroup",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "70",
          { m: ["div", "indexGroup", 1] },
          (node: Element) => {
            w(x, node, x.c.getIndexGroupProps?.(x.p("label")), ["wui-app-shell__index-group"]);
          },
          (pl: Place) => {
            if (x.p("label") !== undefined) {
              el(
                x,
                pl,
                "72",
                { m: ["div"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-app-shell__index-group-label"], {
                    a: { "aria-hidden": "true" },
                  });
                },
                (pl: Place) => {
                  text(x, pl, "73", x.p("label"));
                },
              );
            } else {
            }
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { label: [2] },
      sl: { default: [["div", "indexGroup", 1]] },
    },
    indexItem: {
      n: "AppShellIndexItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "75",
          { m: ["div", "indexItem", 1] },
          (node: Element) => {
            w(x, node, x.c.getIndexItemProps?.({ value: x.p("value") ?? x.p("label") }), [
              "wui-app-shell__index-item",
              x.p("current") ? "wui-app-shell__index-item--current" : undefined,
            ]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "76",
              { m: ["button", "indexButton"], sl: ["icon"] },
              (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getIndexButtonProps?.({
                    current: x.p("current"),
                    onSelect: ls(x, "select")
                      ? () => x.emit("select", x.p("value") ?? x.p("label"))
                      : undefined,
                  }),
                  ["wui-app-shell__index-button"],
                );
              },
              (pl: Place) => {
                if (slotted(x, "icon")) {
                  el(
                    x,
                    pl,
                    "78",
                    { m: ["span"], sl: ["icon"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-app-shell__index-icon"], {
                        a: { "aria-hidden": "true" },
                      });
                    },
                    (pl: Place) => {
                      slot(x, pl, "icon");
                    },
                  );
                } else {
                }
                el(
                  x,
                  pl,
                  "80",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-app-shell__index-label"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "81", x.p("label"));
                    if (x.p("note") !== undefined) {
                      lit(x, pl, "83", " ");
                      el(
                        x,
                        pl,
                        "84",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-app-shell__index-note"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "85", x.p("note"));
                        },
                      );
                    } else {
                    }
                  },
                );
                if (x.p("tail") !== undefined || x.p("action") !== undefined) {
                  if (
                    !(
                      x.p("action") !== undefined &&
                      (x.c.getIndexForm?.(it(x, "presentation")) as unknown) === "column"
                    )
                  ) {
                    lit(x, pl, "88", " ");
                    el(
                      x,
                      pl,
                      "89",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-app-shell__index-tail"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "90", x.p("action") ?? x.p("tail"));
                      },
                    );
                  } else {
                  }
                } else {
                }
              },
            );
            if (
              x.p("action") !== undefined &&
              (x.c.getIndexForm?.(it(x, "presentation")) as unknown) === "column"
            ) {
              el(
                x,
                pl,
                "92",
                { m: ["button", "indexAction"] },
                (node: Element) => {
                  w(x, node, x.c.getIndexActionProps?.(), ["wui-app-shell__index-action"], {
                    on: { click: () => x.emit("action", x.p("value") ?? x.p("label")) },
                  });
                },
                (pl: Place) => {
                  text(x, pl, "93", x.p("action"));
                },
              );
            } else {
              hide(x, [["button", "indexAction"]]);
            }
          },
        );
      },
      p: {
        value: [2],
        label: [2],
        note: [2],
        tail: [2],
        action: [2, undefined, ["button", "indexAction"]],
        current: [1, false],
      },
      w: "AppShellIndex",
      sl: {
        icon: [
          ["button", "indexButton"],
          ["div", "indexItem", 1],
        ],
      },
      pe: [
        ["button", "indexButton"],
        ["button", "indexAction"],
      ],
    },
    main: {
      n: "AppShellMain",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "94",
          { m: ["main", "main", 1] },
          (node: Element) => {
            w(x, node, x.c.getMainProps?.(x.n.v.has("key") ? x.n.v.get("key") : pid(x)), [
              "wui-app-shell__main",
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["main", 0]],
      b: [[effects, [{ w: () => true, run: (x: X) => x.c.placeMain?.(x.n.o) }]]],
      sl: { default: [["main", "main", 1]] },
    },
    pane: {
      n: "AppShellPane",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "96",
          { m: ["section", "pane", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getPaneProps?.({ kind: x.p("kind"), level: x.p("level"), label: x.p("label") }),
              ["wui-app-shell__pane", x.p("flush") ? "wui-app-shell__pane--flush" : undefined],
            );
          },
          (pl: Place) => {
            if (!((x.p("kind") as unknown) === "stay") && (ls(x, "back") || slotted(x, "bar"))) {
              el(
                x,
                pl,
                "98",
                { m: ["div", "paneBar"], q: [["button", "paneBack"]], sl: ["bar"] },
                (node: Element) => {
                  w(x, node, x.c.getPaneBarProps?.(), ["wui-app-shell__pane-bar"]);
                },
                (pl: Place) => {
                  if (ls(x, "back")) {
                    el(
                      x,
                      pl,
                      "100",
                      { m: ["button", "paneBack"] },
                      (node: Element) => {
                        w(
                          x,
                          node,
                          x.c.getPaneBackProps?.((d?: unknown) => x.emit("back", d)),
                          ["wui-app-shell__pane-back"],
                        );
                      },
                      (pl: Place) => {
                        advance(
                          pl,
                          make(x, pl, "101", () => chevronLeftIcon(x.s.h.ownerDocument)),
                        );
                        el(
                          x,
                          pl,
                          "102",
                          { m: ["span"] },
                          (node: Element) => {
                            w(x, node, undefined, ["wui-app-shell__pane-back-label"]);
                          },
                          (pl: Place) => {
                            text(x, pl, "103", x.p("backLabel") ?? appShellStrings.back);
                          },
                        );
                      },
                    );
                  } else {
                    hide(x, [["button", "paneBack"]]);
                  }
                  slot(x, pl, "bar");
                },
              );
            } else {
              hide(x, [
                ["div", "paneBar"],
                ["button", "paneBack"],
              ]);
              unslot(x, ["bar"]);
            }
            el(
              x,
              pl,
              "105",
              { m: ["div", "paneBody"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getPaneBodyProps?.(), ["wui-app-shell__pane-body"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          },
        );
      },
      p: {
        open: [1, false],
        kind: [2, "side"],
        level: [4, 1],
        label: [2],
        backLabel: [2],
        flush: [1, false],
      },
      rf: [["pane", 0]],
      b: [
        [
          effects,
          [
            {
              f: (x: X) => [x.p("open"), x.p("kind"), x.p("level")],
              run: (x: X) => x.c.placePane?.(x.n.o, { kind: x.p("kind"), level: x.p("level") }),
            },
          ],
        ],
      ],
      when: (x: X) => x.p("open"),
      sl: {
        bar: [
          ["div", "paneBar"],
          ["section", "pane", 1],
        ],
        default: [
          ["div", "paneBody"],
          ["section", "pane", 1],
        ],
      },
      pe: [
        ["div", "paneBar"],
        ["button", "paneBack"],
        ["div", "paneBody"],
      ],
    },
    dock: {
      n: "AppShellDock",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "107",
          { m: ["section", "dock", 1] },
          (node: Element) => {
            w(x, node, x.c.getDockProps?.(x.p("player")), ["wui-app-shell__dock"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { player: [1, false] },
      rf: [["dock", 0]],
      b: [
        [
          effects,
          [
            {
              f: (x: X) => x.p("player"),
              run: (x: X) =>
                x.c.placeDock?.(
                  x.n.o,
                  x.p("player"),
                  (d?: unknown) => x.emit("expand", d),
                  () => x.emit("pull", x.c.getDockPull?.()),
                ),
            },
          ],
        ],
      ],
      sl: { default: [["section", "dock", 1]] },
    },
    actions: {
      n: "AppShellActions",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "109",
          { m: ["section", "actions", 1] },
          (node: Element) => {
            w(x, node, x.c.getActionsProps?.(), ["wui-app-shell__actions"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["actions", 0]],
      b: [[effects, [{ w: () => true, run: (x: X) => x.c.placeActions?.(x.n.o) }]]],
      sl: { default: [["section", "actions", 1]] },
    },
  },
  k: [
    "actions",
    "bar",
    "dock",
    "index",
    "indexAction",
    "indexButton",
    "indexEnd",
    "indexExpand",
    "indexGroup",
    "indexItem",
    "indexList",
    "main",
    "nav",
    "navItem",
    "navItems",
    "navLink",
    "navPinned",
    "pane",
    "paneBack",
    "paneBar",
    "paneBody",
    "root",
    "skip",
  ],
  ctl: (x: X) =>
    createAppShellController({
      id: x.s.id(),
      solo: () => x.p("solo"),
      breakpoints: () => x.p("breakpoints"),
      widthSteps: () => x.p("widthSteps"),
      hysteresis: () => x.p("hysteresis"),
      hideOnScroll: () => x.p("hideOnScroll"),
      keyboard: () => x.p("keyboard"),
      skipLabel: () => x.p("skipLabel"),
      get onLayoutChange() {
        const given = x.p("onLayoutChange") as ((...args: unknown[]) => unknown) | undefined;
        return (layout: unknown) => {
          x.emit("layout-change", { layout });
          return given?.(layout);
        };
      },
      locale: () => locale(x.s.h),
      strings: () => appShellStrings,
    } as never),
  pd: discover,
  cb: binding,
  h: hear,
};

/**
 * `<wui-app-shell>`: AppShell, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiAppShellElement extends WuiElement<WuiAppShellEventMap> {
  static override readonly family: Family = family;

  /**
   * Puts the navigation, the row at the top and the dock away, for a video, a game, a book: a
   * `full` pane has the whole window then.
   */
  declare solo: boolean;

  /** Where one layout ends and the next begins, in pixels; those not given keep their default. */
  declare breakpoints: Partial<AppShellBreakpoints> | undefined;

  /** The widths, in pixels, at which `width` changes for those who read it: at no other. */
  declare widthSteps: Partial<AppShellWidths<readonly number[]>> | undefined;

  /** How far past its line, in pixels, a layout with more room is taken. */
  declare hysteresis: number;

  /**
   * How far, in pixels, the content of a phone is scrolled down before its dock steps aside, and
   * up before it is back: 56 and 14.
   */
  declare hideOnScroll: { down?: number; up?: number } | undefined;

  /** Whether an on-screen keyboard covers the end of the shell, or the shell ends above it. */
  declare keyboard: "cover" | "avoid";

  /**
   * The words of the link to the content, the first stop of the Tab key. Default: "Skip to
   * content".
   */
  declare skipLabel: string | undefined;

  /** Called with the layout as it becomes another one. */
  declare onLayoutChange: ((layout: AppShellLayout) => void) | undefined;
}

/** Registers `<wui-app-shell>`; safe to call more than once. */
export function defineAppShell(): void {
  define("wui-app-shell", WuiAppShellElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-app-shell": WuiAppShellElement;
  }
}
