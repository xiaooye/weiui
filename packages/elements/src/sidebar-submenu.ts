// Generated from packages/core/src/blueprint/components/sidebar-submenu.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 08ee32f65c1a648c
import { createSidebarSubmenuController } from "@weiui/core/controllers";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { binding, ch, ov } from "./runtime/models.js";
import { el, hide, lit, slot, slotted, text, unslot } from "./runtime/render.js";

/** The events `<wui-sidebar-sub-menu>` and its parts dispatch. */
export interface WuiSidebarSubMenuEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
}

/** SidebarSubMenu's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "sidebar",
  root: {
    n: "SidebarSubMenu",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "submenu", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-sidebar__submenu"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["button", "submenuTrigger"],
              q: [["span", "submenuIndicator"]],
              sl: ["icon", "label"],
            },
            (node: Element) => {
              w(x, node, x.c.getTriggerProps?.(), [
                "wui-sidebar__item",
                "wui-sidebar__submenu-trigger",
              ]);
            },
            (pl: Place) => {
              if (slotted(x, "icon")) {
                el(
                  x,
                  pl,
                  "4",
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
                "6",
                { m: ["span"], sl: ["label"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-sidebar__label"]);
                },
                (pl: Place) => {
                  slot(x, pl, "label", (pl: Place) => {
                    text(x, pl, "8", x.p("label"));
                  });
                },
              );
              el(
                x,
                pl,
                "9",
                { m: ["span", "submenuIndicator"] },
                (node: Element) => {
                  w(x, node, x.c.getIndicatorProps?.(), ["wui-sidebar__submenu-chevron"]);
                },
                (pl: Place) => {
                  lit(x, pl, "10", "▸");
                },
              );
            },
          );
          if (x.c.isOpen?.()) {
            el(
              x,
              pl,
              "12",
              { m: ["div", "submenuContent"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getContentProps?.(), ["wui-sidebar__submenu-children"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          } else {
            hide(x, [["div", "submenuContent"]]);
            unslot(x, ["default"]);
          }
        },
      );
    },
    p: { id: [2], defaultOpen: [1, false, undefined, "open"], label: [2] },
    sl: {
      icon: [
        ["button", "submenuTrigger"],
        ["div", "submenu", 1],
      ],
      label: [
        ["button", "submenuTrigger"],
        ["div", "submenu", 1],
      ],
      default: [
        ["div", "submenuContent"],
        ["div", "submenu", 1],
      ],
    },
    pe: [
      ["button", "submenuTrigger"],
      ["span", "submenuIndicator"],
      ["div", "submenuContent"],
    ],
  },
  k: ["submenu", "submenuContent", "submenuIndicator", "submenuTrigger"],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createSidebarSubmenuController({
      id: x.s.id(),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
    } as never),
  cb: binding,
};

/**
 * `<wui-sidebar-sub-menu>`: SidebarSubMenu, upgraded in place from the HTML a consumer writes
 * (see the README's reference).
 */
export class WuiSidebarSubMenuElement extends WuiElement<WuiSidebarSubMenuEventMap> {
  static override readonly family: Family = family;

  /** Its button's label; the `label` slot can stand in. */
  declare label: string | undefined;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-sidebar-sub-menu>`; safe to call more than once. */
export function defineSidebarSubMenu(): void {
  define("wui-sidebar-sub-menu", WuiSidebarSubMenuElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-sidebar-sub-menu": WuiSidebarSubMenuElement;
  }
}
