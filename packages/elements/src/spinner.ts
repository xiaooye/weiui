// Generated from packages/core/src/blueprint/components/spinner.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 2edf4920315c7883
import { semanticPart, spinnerStrings } from "@weiui/core";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { el, text } from "./runtime/render.js";

/** The events `<wui-spinner>` and its parts dispatch. */
export interface WuiSpinnerEventMap extends HTMLElementEventMap {}

/** Spinner's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "spinner",
  root: {
    n: "Spinner",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("spinner", "root", {} as never) },
            [
              "wui-spinner",
              !((x.p("color") as unknown) === "default")
                ? x.p("color") === undefined || x.p("color") === null
                  ? undefined
                  : `wui-spinner--${x.p("color")}`
                : undefined,
            ],
            {
              d: { role: "status" },
              a: { "aria-label": x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label },
              s: {
                width:
                  (x.p("size") as unknown) === "sm"
                    ? "16px"
                    : (x.p("size") as unknown) === "lg"
                      ? "32px"
                      : "24px",
                height:
                  (x.p("size") as unknown) === "sm"
                    ? "16px"
                    : (x.p("size") as unknown) === "lg"
                      ? "32px"
                      : "24px",
              },
            },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["span"] },
            (node: Element) => {
              w(x, node, undefined, ["wui-sr-only"]);
            },
            (pl: Place) => {
              text(x, pl, "3", x.p("label") ?? (spinnerStrings as unknown as Dyn)?.label);
            },
          );
        },
      );
    },
    p: { size: [2, "md"], label: [2], color: [2, "default"] },
  },
  k: [],
};

/**
 * `<wui-spinner>`: Spinner, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSpinnerElement extends WuiElement<WuiSpinnerEventMap> {
  static override readonly family: Family = family;

  /** Its size. */
  declare size: "sm" | "md" | "lg";

  /** What a reader hears. Default: the strings table's `spinner.label`. */
  declare label: string | undefined;

  /** Its colour; `default` is the text's. */
  declare color: "default" | "primary" | "success" | "warning" | "destructive";
}

/** Registers `<wui-spinner>`; safe to call more than once. */
export function defineSpinner(): void {
  define("wui-spinner", WuiSpinnerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-spinner": WuiSpinnerElement;
  }
}
