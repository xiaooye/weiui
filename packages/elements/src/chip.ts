// Generated from packages/core/src/blueprint/components/chip.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 89c19e124e3086e4
import { chipStrings, removeKeepingFocus, semanticPart } from "@weiui/core";
import { effects } from "./runtime/effects.js";
import {
  define,
  type Family,
  otext,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { method } from "./runtime/expr.js";
import { hear, ls } from "./runtime/listens.js";
import { el, lit, slot, slotted } from "./runtime/render.js";

/** The events `<wui-chip>` and its parts dispatch. */
export interface WuiChipEventMap extends HTMLElementEventMap {
  /**
   * Chip's `remove`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  remove: CustomEvent<unknown>;
}

/** Chip's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "chip",
  root: {
    n: "Chip",
    r: (x: X, pl: Place) => {
      if (ls(x, "click")) {
        el(
          x,
          pl,
          "2",
          { m: ["span", undefined, 1] },
          (node: Element) => {
            w(
              x,
              node,
              { attributes: semanticPart("chip", "root", {} as never) },
              [
                "wui-chip",
                x.p("disabled") ? "wui-chip--disabled" : undefined,
                "wui-chip--clickable",
                (
                  {
                    primary: "wui-chip--primary",
                    success: "wui-chip--success",
                    warning: "wui-chip--warning",
                    destructive: "wui-chip--destructive",
                  } as Record<string, string>
                )[String(x.p("color"))],
                ({ sm: "wui-chip--sm", lg: "wui-chip--lg" } as Record<string, string>)[
                  String(x.p("size"))
                ],
                ({ outlined: "wui-chip--outlined" } as Record<string, string>)[
                  String(x.p("variant"))
                ],
              ],
              {
                a: {
                  "aria-disabled": x.p("disabled") ? "true" : undefined,
                  "data-disabled": x.p("disabled") ? "" : undefined,
                },
                hn: 1,
              },
            );
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "3",
              { m: ["button"], sl: ["icon", "default"], r: "root" },
              (node: Element) => {
                w(x, node, undefined, ["wui-chip__action"], {
                  a: { type: "button", disabled: x.p("disabled") },
                  fa: 1,
                });
              },
              (pl: Place) => {
                if (slotted(x, "icon")) {
                  el(
                    x,
                    pl,
                    "5",
                    { m: ["span"], sl: ["icon"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-chip__icon"], { a: { "aria-hidden": "true" } });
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
                  "7",
                  { m: ["span"], sl: ["default"], r: "label" },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-chip__label"]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "default", undefined, 1);
                  },
                );
              },
            );
            if (ls(x, "remove") && !x.p("disabled")) {
              el(
                x,
                pl,
                "10",
                { m: ["button"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-chip__remove"], {
                    a: {
                      type: "button",
                      "aria-label": method(
                        chipStrings,
                        "remove",
                        x.n.v.has("label") ? x.n.v.get("label") : "",
                      ),
                    },
                    on: {
                      click: () =>
                        removeKeepingFocus(
                          (x.ref("chip") ?? x.ref("root")) as never,
                          ((d?: unknown) => x.emit("remove", d)) as never,
                        ),
                    },
                  });
                },
                (pl: Place) => {
                  lit(x, pl, "11", "×");
                },
              );
            } else {
            }
          },
        );
      } else {
        el(
          x,
          pl,
          "12",
          { m: ["span", undefined, 1] },
          (node: Element) => {
            w(
              x,
              node,
              { attributes: semanticPart("chip", "root", {} as never) },
              [
                "wui-chip",
                x.p("disabled") ? "wui-chip--disabled" : undefined,
                (
                  {
                    primary: "wui-chip--primary",
                    success: "wui-chip--success",
                    warning: "wui-chip--warning",
                    destructive: "wui-chip--destructive",
                  } as Record<string, string>
                )[String(x.p("color"))],
                ({ sm: "wui-chip--sm", lg: "wui-chip--lg" } as Record<string, string>)[
                  String(x.p("size"))
                ],
                ({ outlined: "wui-chip--outlined" } as Record<string, string>)[
                  String(x.p("variant"))
                ],
              ],
              {
                a: {
                  "aria-disabled": x.p("disabled") ? "true" : undefined,
                  "data-disabled": x.p("disabled") ? "" : undefined,
                },
              },
            );
          },
          (pl: Place) => {
            if (slotted(x, "icon")) {
              el(
                x,
                pl,
                "14",
                { m: ["span"], sl: ["icon"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-chip__icon"], { a: { "aria-hidden": "true" } });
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
              "16",
              { m: ["span"], sl: ["default"], r: "label" },
              (node: Element) => {
                w(x, node, undefined, ["wui-chip__label"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
            if (ls(x, "remove") && !x.p("disabled")) {
              el(
                x,
                pl,
                "19",
                { m: ["button"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-chip__remove"], {
                    a: {
                      type: "button",
                      "aria-label": method(
                        chipStrings,
                        "remove",
                        x.n.v.has("label") ? x.n.v.get("label") : "",
                      ),
                    },
                    on: {
                      click: () =>
                        removeKeepingFocus(
                          (x.ref("chip") ?? x.ref("root")) as never,
                          ((d?: unknown) => x.emit("remove", d)) as never,
                        ),
                    },
                  });
                },
                (pl: Place) => {
                  lit(x, pl, "20", "×");
                },
              );
            } else {
            }
          },
        );
      }
    },
    p: { disabled: [1, false], color: [2, "default"], size: [2, "md"], variant: [2, "filled"] },
    fw: ["button"],
    rf: [
      ["chip", 0],
      ["root", ["button"]],
      ["label", ["span"]],
      ["root", 0],
      ["label", ["span"]],
    ],
    b: [[effects, [{ a: 1, run: (x: X) => x.so("label", otext(x.ref("label") as never)) }]]],
    sl: {
      icon: [["button"], ["span", undefined, 1]],
      default: [["button"], ["span", undefined, 1]],
    },
  },
  k: [],
  h: hear,
};

/**
 * `<wui-chip>`: Chip, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiChipElement extends WuiElement<WuiChipEventMap> {
  static override readonly family: Family = family;

  /** Out of reach: no press and no remove button. */
  declare disabled: boolean;

  /** @remarks Semantic color of the chip. */
  declare color: "default" | "primary" | "success" | "warning" | "destructive";

  /** @remarks Chip height, padding and typography scale. */
  declare size: "sm" | "md" | "lg";

  /** @remarks Filled or outlined appearance of the chip. */
  declare variant: "filled" | "outlined";
}

/** Registers `<wui-chip>`; safe to call more than once. */
export function defineChip(): void {
  define("wui-chip", WuiChipElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-chip": WuiChipElement;
  }
}
