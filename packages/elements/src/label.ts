// Generated from packages/core/src/blueprint/components/label.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f07a37d040ce12a3
import { semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, lit, slot } from "./runtime/render.js";

/** The events `<wui-label>` and its parts dispatch. */
export interface WuiLabelEventMap extends HTMLElementEventMap {}

/** Label's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "label",
  root: {
    n: "Label",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["label", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("label", "root", {} as never) },
            [
              "wui-label",
              !((x.p("size") as unknown) === "md")
                ? x.p("size") === undefined || x.p("size") === null
                  ? undefined
                  : `wui-label--${x.p("size")}`
                : undefined,
              x.p("disabled") ? "wui-label--disabled" : undefined,
            ],
            { a: { "data-disabled": x.p("disabled") ? "" : undefined }, fa: 1 },
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (x.p("required")) {
            el(
              x,
              pl,
              "4",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-label__required"], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                lit(x, pl, "5", "*");
              },
            );
          } else {
          }
        },
      );
    },
    p: { required: [1, false], size: [2, "md"], disabled: [1, false] },
    o: ["label", undefined, 1],
    sl: { default: [["label", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-label>`: Label, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiLabelElement extends WuiElement<WuiLabelEventMap> {
  static override readonly family: Family = family;

  /** Shows a required mark ("*") after the text. */
  declare required: boolean;

  /** Its size. */
  declare size: "sm" | "md" | "lg";

  /** Dims it, for a disabled control. */
  declare disabled: boolean;
}

/** Registers `<wui-label>`; safe to call more than once. */
export function defineLabel(): void {
  define("wui-label", WuiLabelElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-label": WuiLabelElement;
  }
}
