// Generated from packages/core/src/blueprint/components/progress-bar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 0a874a3f9dfbe01d
import { progressBarStrings, semanticPart } from "@weiui/core";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat, math } from "./runtime/expr.js";
import { el, text } from "./runtime/render.js";

/** The events `<wui-progress-bar>` and its parts dispatch. */
export interface WuiProgressBarEventMap extends HTMLElementEventMap {}

/** ProgressBar's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "progress-bar",
  root: {
    n: "ProgressBar",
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
            { attributes: semanticPart("progress-bar", "root", {} as never) },
            [
              "wui-progress",
              !((x.p("size") as unknown) === "md")
                ? x.p("size") === undefined || x.p("size") === null
                  ? undefined
                  : `wui-progress--${x.p("size")}`
                : undefined,
              !((x.p("color") as unknown) === "primary")
                ? x.p("color") === undefined || x.p("color") === null
                  ? undefined
                  : `wui-progress--${x.p("color")}`
                : undefined,
              x.p("indeterminate") ? "wui-progress--indeterminate" : undefined,
              x.p("showLabel") && !x.p("indeterminate") ? "wui-progress--with-label" : undefined,
            ],
            {
              d: { role: "progressbar" },
              a: {
                "aria-valuenow": x.p("indeterminate") ? undefined : x.p("value"),
                "aria-valuemin": 0,
                "aria-valuemax": x.p("max"),
                "aria-label": x.p("label") ?? (progressBarStrings as unknown as Dyn)?.label,
              },
            },
          );
        },
        (pl: Place) => {
          el(x, pl, "2", { m: ["div"] }, (node: Element) => {
            w(x, node, undefined, ["wui-progress__bar"], {
              s: {
                "inline-size": x.p("indeterminate")
                  ? undefined
                  : concat(
                      math(
                        "min",
                        100,
                        math("max", 0, math("*", math("/", x.p("value"), x.p("max")), 100)),
                      ),
                      "%",
                    ),
              },
            });
          });
          if (x.p("showLabel") && !x.p("indeterminate")) {
            el(
              x,
              pl,
              "4",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-progress__label"], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                text(
                  x,
                  pl,
                  "5",
                  concat(
                    math(
                      "round",
                      math(
                        "min",
                        100,
                        math("max", 0, math("*", math("/", x.p("value"), x.p("max")), 100)),
                      ),
                    ),
                    "%",
                  ),
                );
              },
            );
          } else {
          }
        },
      );
    },
    p: {
      value: [4, 0],
      max: [4, 100],
      size: [2, "md"],
      color: [2, "primary"],
      indeterminate: [1, false],
      label: [2],
      showLabel: [1, false],
    },
  },
  k: [],
};

/**
 * `<wui-progress-bar>`: ProgressBar, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiProgressBarElement extends WuiElement<WuiProgressBarEventMap> {
  static override readonly family: Family = family;

  /** How far along it is. */
  declare value: number;

  /** The value when it is done. */
  declare max: number;

  /** Its height. */
  declare size: "sm" | "md" | "lg";

  /** Its colour. */
  declare color: "primary" | "success" | "destructive" | "warning";

  /** Under way, how far unknown. */
  declare indeterminate: boolean;

  /** What a reader hears it named. Default: the strings table's. */
  declare label: string | undefined;

  /** Shows the percent ("42%") over the bar. */
  declare showLabel: boolean;
}

/** Registers `<wui-progress-bar>`; safe to call more than once. */
export function defineProgressBar(): void {
  define("wui-progress-bar", WuiProgressBarElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-progress-bar": WuiProgressBarElement;
  }
}
