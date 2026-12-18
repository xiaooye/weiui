// Generated from packages/core/src/blueprint/components/alert.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 2881a6a7aa18928c
import { type AlertVariant, alertStrings } from "@weiui/core";
import { createAlertController } from "@weiui/core/controllers";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { closeIcon } from "./runtime/glyphs.js";
import { binding } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { advance, cleared, el, hide, make, slot, slotted, text, unslot } from "./runtime/render.js";

/** The events `<wui-alert>` and its parts dispatch. */
export interface WuiAlertEventMap extends HTMLElementEventMap {
  /**
   * Alert's `dismiss`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  dismiss: CustomEvent<unknown>;
}

/** Alert's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "alert",
  root: {
    n: "Alert",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-alert",
            x.p("color") === undefined || x.p("color") === null
              ? undefined
              : `wui-alert--${x.p("color")}`,
          ]);
        },
        (pl: Place) => {
          if (!cleared(x, "icon")) {
            el(
              x,
              pl,
              "3",
              { m: ["span", "icon"], sl: ["icon"] },
              (node: Element) => {
                w(x, node, x.c.getIconProps?.(), ["wui-alert__icon"]);
              },
              (pl: Place) => {
                slot(x, pl, "icon", (pl: Place) => {
                  text(
                    x,
                    pl,
                    "5",
                    (x.p("color") as unknown) === "success"
                      ? "✓"
                      : (x.p("color") as unknown) === "warning"
                        ? "⚠"
                        : (x.p("color") as unknown) === "destructive"
                          ? "✕"
                          : "ℹ",
                  );
                });
              },
            );
          } else {
            hide(x, [["span", "icon"]]);
            unslot(x, ["icon"]);
          }
          el(
            x,
            pl,
            "6",
            { m: ["div", "body"], sl: ["default"] },
            (node: Element) => {
              w(x, node, x.c.getBodyProps?.(), ["wui-alert__body"]);
            },
            (pl: Place) => {
              slot(x, pl, "default", undefined, 1);
            },
          );
          if (slotted(x, "action")) {
            el(
              x,
              pl,
              "9",
              { m: ["div", "action"], sl: ["action"] },
              (node: Element) => {
                w(x, node, x.c.getActionProps?.(), ["wui-alert__action"]);
              },
              (pl: Place) => {
                slot(x, pl, "action");
              },
            );
          } else {
            hide(x, [["div", "action"]]);
          }
          if (x.p("dismissible")) {
            el(
              x,
              pl,
              "12",
              { m: ["button", "close"] },
              (node: Element) => {
                w(x, node, x.c.getCloseProps?.(), ["wui-alert__close"]);
              },
              (pl: Place) => {
                advance(
                  pl,
                  make(x, pl, "13", () => closeIcon(x.s.h.ownerDocument)),
                );
              },
            );
          } else {
            hide(x, [["button", "close"]]);
          }
        },
      );
    },
    p: { color: [2, "info"], dismissible: [1, false] },
    when: (x: X) => !x.c.isDismissed?.(),
    sl: {
      icon: [
        ["span", "icon"],
        ["div", "root", 1],
      ],
      default: [
        ["div", "body"],
        ["div", "root", 1],
      ],
      action: [
        ["div", "action"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["span", "icon"],
      ["div", "body"],
      ["div", "action"],
      ["button", "close"],
    ],
  },
  parts: {
    title: {
      n: "AlertTitle",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "14",
          { m: ["h5", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-alert__title"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["h5", undefined, 1]] },
    },
    description: {
      n: "AlertDescription",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "16",
          { m: ["p", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-alert__description"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["p", undefined, 1]] },
    },
  },
  k: ["action", "body", "close", "description", "icon", "root", "title"],
  ctl: (x: X) =>
    createAlertController({
      color: () => x.p("color"),
      onDismiss: (d?: unknown) => x.emit("dismiss", d),
      strings: () => alertStrings,
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-alert>`: Alert, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiAlertElement extends WuiElement<WuiAlertEventMap> {
  static override readonly family: Family = family;

  /**
   * How severe the message is: its intent, as `color` names it on every component. Shown as the
   * root's `data-variant`.
   */
  declare color: AlertVariant;

  /** Whether it has a dismiss button. */
  declare dismissible: boolean;
}

/** Registers `<wui-alert>`; safe to call more than once. */
export function defineAlert(): void {
  define("wui-alert", WuiAlertElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-alert": WuiAlertElement;
  }
}
