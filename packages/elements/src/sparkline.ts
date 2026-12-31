// Generated from packages/core/src/blueprint/components/sparkline.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 24bb24d78e7cad28
import { sparklineStrings } from "@weiui/core";
import { createSparklineController } from "@weiui/core/controllers";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, text } from "./runtime/render.js";

/** The events `<wui-sparkline>` and its parts dispatch. */
export interface WuiSparklineEventMap extends HTMLElementEventMap {
  /**
   * Sparkline's `targetChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  targetChange: CustomEvent<unknown>;
}

/** Sparkline's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "sparkline",
  root: {
    n: "Sparkline",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(
            x,
            node,
            x.c.getRootProps?.(),
            [
              "wui-sparkline",
              !((x.p("color") as unknown) === "default")
                ? x.p("color") === undefined || x.p("color") === null
                  ? undefined
                  : `wui-sparkline--${x.p("color")}`
                : undefined,
              x.p("filled") ? "wui-sparkline--filled" : undefined,
            ],
            { s: { "--wui-sparkline-height": x.p("height") } },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div", "plot"], q: [["div", "mark"]] },
            (node: Element) => {
              w(x, node, x.c.getPlotProps?.(), ["wui-sparkline__plot"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["div", "mark"] }, (node: Element) => {
                w(x, node, x.c.getMarkProps?.(), ["wui-sparkline__mark"]);
              });
            },
          );
          if (x.c.getState?.().point !== undefined) {
            el(
              x,
              pl,
              "5",
              { m: ["div", "readout"] },
              (node: Element) => {
                w(x, node, x.c.getReadoutProps?.(), ["wui-sparkline__readout"]);
              },
              (pl: Place) => {
                el(x, pl, "6", { m: ["span"] }, undefined, (pl: Place) => {
                  text(x, pl, "7", x.c.getReadout?.());
                });
              },
            );
          } else {
            hide(x, [["div", "readout"]]);
          }
          if (x.c.hasTarget?.()) {
            el(
              x,
              pl,
              "9",
              { m: ["div", "target"] },
              (node: Element) => {
                w(x, node, x.c.getTargetProps?.(), ["wui-sparkline__target"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "10",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-sparkline__target-label"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "11", x.c.getTargetText?.());
                  },
                );
              },
            );
          } else {
            hide(x, [["div", "target"]]);
          }
        },
      );
    },
    p: {
      values: [12],
      labels: [8],
      shape: [2, "line"],
      interactive: [1, false],
      target: [4],
      targetStep: [4, 1],
      label: [2],
      formatValue: [16],
      height: [4, 48],
      color: [2, "default"],
      filled: [1, false],
    },
  },
  k: ["mark", "plot", "readout", "root", "target"],
  ctl: (x: X) =>
    createSparklineController({
      values: () => x.p("values"),
      labels: () => x.p("labels"),
      shape: () => x.p("shape"),
      interactive: () => x.p("interactive"),
      target: () => x.p("target"),
      get onTargetChange() {
        return ls(x, "targetChange") ? (d?: unknown) => x.emit("targetChange", d) : undefined;
      },
      targetStep: () => x.p("targetStep"),
      label: () => x.p("label"),
      get formatValue() {
        return x.p("formatValue");
      },
      locale: () => locale(x.s.h),
      strings: () => sparklineStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-sparkline>`: Sparkline, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiSparklineElement extends WuiElement<WuiSparklineEventMap> {
  static override readonly family: Family = family;

  /** The values, in even steps, the oldest first. */
  declare values: readonly number[];

  /** What each value is of: a day, a month. Read with it. */
  declare labels: readonly string[] | undefined;

  declare shape: "line" | "step";

  /** Whether a press or the arrow keys read its points. */
  declare interactive: boolean;

  /** A value that is waited for: a dashed line. */
  declare target: number | undefined;

  /** What a moved target is a whole number of. */
  declare targetStep: number;

  /** What it shows, for a screen reader. */
  declare label: string | undefined;

  /** A value as text. */
  declare formatValue: ((value: number) => string) | undefined;

  /** How tall it is, in pixels. */
  declare height: number;

  /** Its colour: how what it shows is. */
  declare color: "default" | "primary" | "success" | "warning" | "destructive";

  /** A faint ground under its line. */
  declare filled: boolean;
}

/** Registers `<wui-sparkline>`; safe to call more than once. */
export function defineSparkline(): void {
  define("wui-sparkline", WuiSparklineElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-sparkline": WuiSparklineElement;
  }
}
