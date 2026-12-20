// Generated from packages/core/src/blueprint/components/bottom-nav.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d6a881dd19155188
import { bottomNavStrings, semanticPart } from "@weiui/core";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { method } from "./runtime/expr.js";
import { binding, lv } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, slot, slotted, text, unslot } from "./runtime/render.js";

/** The events `<wui-bottom-nav>` and its parts dispatch. */
export interface WuiBottomNavEventMap extends HTMLElementEventMap {
  /**
   * BottomNav's value a user asked for, dispatched on its element; it bubbles. Cancelable:
   * preventing it keeps the value as it was.
   */
  "value-change": CustomEvent<string>;
}

/** BottomNav's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "bottom-nav",
  root: {
    n: "BottomNav",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["nav", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("bottom-nav", "root", {} as never) },
            ["wui-bottom-nav"],
            {
              d: { role: "navigation", "aria-label": (bottomNavStrings as unknown as Dyn)?.label },
              a: { "data-show-labels": x.p("showLabels") },
            },
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { showLabels: [2, "always"], defaultValue: [2, undefined, undefined, "value"] },
    pv: ["value"],
    lm: { value: ["value-change", "defaultValue"] },
    sl: { default: [["nav", undefined, 1]] },
  },
  parts: {
    item: {
      n: "BottomNavItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["button", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-bottom-nav__item"], {
              d: { type: "button" },
              a: {
                "data-active":
                  (x.p("active") ??
                  (x.p("value") !== undefined &&
                    ((ctx(x, "wui-bottom-nav") as unknown as Dyn)?.value as unknown) ===
                      x.p("value")))
                    ? ""
                    : undefined,
                "aria-current":
                  (x.p("active") ??
                  (x.p("value") !== undefined &&
                    ((ctx(x, "wui-bottom-nav") as unknown as Dyn)?.value as unknown) ===
                      x.p("value")))
                    ? "page"
                    : undefined,
              },
              on: {
                click: () =>
                  x.p("value") !== undefined
                    ? method(ctx(x, "wui-bottom-nav"), "setValue", x.p("value"))
                    : undefined,
              },
            });
          },
          (pl: Place) => {
            if (slotted(x, "icon")) {
              el(
                x,
                pl,
                "5",
                { m: ["span"], sl: ["icon", "badge"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-bottom-nav__icon-wrapper"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "6",
                    { m: ["span"], sl: ["icon"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-bottom-nav__icon"], {
                        a: { "aria-hidden": "true" },
                      });
                    },
                    (pl: Place) => {
                      slot(x, pl, "icon");
                    },
                  );
                  if (slotted(x, "badge")) {
                    el(
                      x,
                      pl,
                      "9",
                      { m: ["span"], sl: ["badge"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-bottom-nav__badge"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        slot(x, pl, "badge");
                      },
                    );
                  } else {
                  }
                },
              );
            } else {
              unslot(x, ["badge"]);
            }
            el(
              x,
              pl,
              "11",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-bottom-nav__label"], {
                  a: {
                    "data-active":
                      (x.p("active") ??
                      (x.p("value") !== undefined &&
                        ((ctx(x, "wui-bottom-nav") as unknown as Dyn)?.value as unknown) ===
                          x.p("value")))
                        ? ""
                        : undefined,
                  },
                });
              },
              (pl: Place) => {
                text(x, pl, "12", x.p("label"));
              },
            );
          },
        );
      },
      p: { label: [2], value: [2], active: [1] },
      b: [[checks, { c: { name: "BottomNavItem", visible: "BottomNavItem" } }]],
      sl: { icon: [["button", undefined, 1]], badge: [["button", undefined, 1]] },
    },
  },
  k: ["item"],
  models: { value: [2, "value-change", (x: X) => lv(x.s, x.n, "value"), "defaultValue"] },
  pd: discover,
  cb: binding,
};

/**
 * `<wui-bottom-nav>`: BottomNav, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiBottomNavElement extends WuiElement<WuiBottomNavEventMap> {
  static override readonly family: Family = family;

  /** When the items show their labels. */
  declare showLabels: "always" | "active" | "never";

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-bottom-nav>`; safe to call more than once. */
export function defineBottomNav(): void {
  define("wui-bottom-nav", WuiBottomNavElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-bottom-nav": WuiBottomNavElement;
  }
}
