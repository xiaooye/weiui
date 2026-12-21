// Generated from packages/core/src/blueprint/components/sidebar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c413fc6d36433449
import { sidebarStrings } from "@weiui/core";
import { createSidebarController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  otext,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { pid } from "./runtime/pid.js";
import { el, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-sidebar>` and its parts dispatch. */
export interface WuiSidebarEventMap extends HTMLElementEventMap {
  /** The collapsed a user asked for. Cancelable: preventing it keeps the collapsed as it was. */
  "collapsed-change": CustomEvent<boolean>;
}

/** Sidebar's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "sidebar",
  root: {
    n: "Sidebar",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["aside", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-sidebar"], { d: { role: "complementary" } });
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { id: [2], defaultCollapsed: [1, false, undefined, "collapsed"] },
    sl: { default: [["aside", "root", 1]] },
  },
  parts: {
    header: {
      n: "SidebarHeader",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["div", "header", 1] },
          (node: Element) => {
            w(x, node, x.c.getHeaderProps?.(), ["wui-sidebar__header"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "header", 1]] },
    },
    content: {
      n: "SidebarContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "5",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(), ["wui-sidebar__content"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "content", 1]] },
    },
    footer: {
      n: "SidebarFooter",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "7",
          { m: ["div", "footer", 1] },
          (node: Element) => {
            w(x, node, x.c.getFooterProps?.(), ["wui-sidebar__footer"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "footer", 1]] },
    },
    trigger: {
      n: "SidebarTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "9",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), ["wui-sidebar__trigger"], {
              d: { "aria-label": (sidebarStrings as unknown as Dyn)?.toggle },
            });
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              el(
                x,
                pl,
                "11",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-sidebar__trigger-icon"], {
                    a: { "aria-hidden": "true" },
                  });
                },
                (pl: Place) => {
                  text(x, pl, "12", x.c.isCollapsed?.() ? "☰" : "←");
                },
              );
            });
          },
        );
      },
      b: [[checks, { c: { name: "SidebarTrigger", visible: "SidebarTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    item: {
      n: "SidebarItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "13",
          { m: ["button", "item", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getItemProps?.({
                active: x.p("active"),
                label: x.p("tooltip") ?? (x.n.v.has("label") ? x.n.v.get("label") : ""),
              }),
              ["wui-sidebar__item"],
              { d: { type: "button" } },
            );
          },
          (pl: Place) => {
            if (slotted(x, "icon")) {
              el(
                x,
                pl,
                "15",
                { m: ["span"], sl: ["icon"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-sidebar__icon"], { a: { "aria-hidden": "true" } });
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
              "17",
              { m: ["span"], sl: ["default"], r: "label" },
              (node: Element) => {
                w(x, node, undefined, ["wui-sidebar__label"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          },
        );
      },
      p: { active: [1, false], tooltip: [2] },
      rf: [["label", ["span"]]],
      b: [
        [effects, [{ a: 1, run: (x: X) => x.so("label", otext(x.ref("label") as never)) }]],
        [checks, { c: { name: "SidebarItem", visible: "SidebarItem" } }],
      ],
      sl: { icon: [["button", "item", 1]], default: [["button", "item", 1]] },
    },
    group: {
      n: "SidebarGroup",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "19",
          { m: ["div", "group", 1] },
          (node: Element) => {
            w(x, node, x.c.getGroupProps?.(x.n.v.has("key") ? x.n.v.get("key") : pid(x)), [
              "wui-sidebar__group",
            ]);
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
    groupLabel: {
      n: "SidebarGroupLabel",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "21",
          { m: ["div", "groupLabel", 1] },
          (node: Element) => {
            w(x, node, x.c.getGroupLabelProps?.(it(x, "key")), ["wui-sidebar__group-label"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      w: "SidebarGroup",
      sl: { default: [["div", "groupLabel", 1]] },
    },
  },
  k: ["content", "footer", "group", "groupLabel", "header", "item", "root", "trigger"],
  models: { collapsed: [1, "collapsed-change", (x: X) => x.c.isCollapsed?.(), "defaultCollapsed"] },
  ctl: (x: X) =>
    createSidebarController({
      id: x.s.id(),
      collapsed: () => ov(x.s, "collapsed"),
      defaultCollapsed: x.p("defaultCollapsed"),
      onCollapsedChange: (v: unknown) => ch(x.s, undefined, "collapsed", v),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-sidebar>`: Sidebar, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSidebarElement extends WuiElement<WuiSidebarEventMap> {
  static override readonly family: Family = family;

  /**
   * The collapsed now: setting it changes it without an event. Its attribute `collapsed` is where
   * it starts (the collapsed at first, while it holds its own state).
   */
  declare collapsed: boolean;
}

/** Registers `<wui-sidebar>`; safe to call more than once. */
export function defineSidebar(): void {
  define("wui-sidebar", WuiSidebarElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-sidebar": WuiSidebarElement;
  }
}
