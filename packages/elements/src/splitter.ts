// Generated from packages/core/src/blueprint/components/splitter.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 1cfbb4cc80dc6d60
import { measureElement, readDirection, type SplitterOrientation } from "@weiui/core";
import { createSplitterController } from "@weiui/core/controllers";
import { collect } from "./runtime/collect.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  type State,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { math } from "./runtime/expr.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, hide, slot } from "./runtime/render.js";

/** The events `<wui-splitter>` and its parts dispatch. */
export interface WuiSplitterEventMap extends HTMLElementEventMap {
  /** The sizes a user asked for. Cancelable: preventing it keeps the sizes as it was. */
  "sizes-change": CustomEvent<readonly number[]>;
}

/** Splitter's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "splitter",
  root: {
    n: "Splitter",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-splitter",
            (x.p("orientation") as unknown) === "vertical" ? "wui-splitter--vertical" : undefined,
          ]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      orientation: [2, "horizontal"],
      defaultSizes: [12, undefined, undefined, "sizes"],
    },
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    panel: {
      n: "SplitterPanel",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["div", "panel", 1] },
          (node: Element) => {
            w(x, node, x.c.getPanelProps?.(x.n.i), ["wui-splitter__panel"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
        if (math("\u003c", x.n.i, math("-", (x.c.getSizes?.() as unknown as Dyn)?.length, 1))) {
          el(
            x,
            pl,
            "6",
            { m: ["div", "handle"] },
            (node: Element) => {
              w(x, node, x.c.getHandleProps?.(x.n.i), ["wui-splitter__handle"]);
            },
            (pl: Place) => {
              el(x, pl, "7", { m: ["div"] }, (node: Element) => {
                w(x, node, undefined, ["wui-splitter__handle-dot"]);
              });
            },
          );
        } else {
          hide(x, [["div", "handle"]]);
        }
      },
      fr: 1,
      p: {
        minSize: [4, 10],
        maxSize: [4, 90],
        defaultSize: [4],
        collapsible: [1, false],
        collapsedSize: [4, 0],
        label: [2],
      },
      rf: [["panel", 0]],
      sl: { default: [["div", "panel", 1]] },
      pe: [["div", "handle"]],
    },
  },
  k: ["handle", "panel", "root"],
  models: { sizes: [12, "sizes-change", (x: X) => x.c.getSizes?.(), "defaultSizes"] },
  ctl: (x: X) =>
    createSplitterController({
      id: x.s.id(),
      panels: () => x.s.k.get("collected:SplitterPanel"),
      orientation: () => x.p("orientation"),
      sizes: () => ov(x.s, "sizes"),
      defaultSizes: () => x.p("defaultSizes"),
      onSizesChange: (v: unknown) => ch(x.s, undefined, "sizes", v),
      measure: measureElement,
      direction: readDirection,
    } as never),
  pre: (s: State) => {
    collect(s, "Splitter", {
      p: ["SplitterPanel"],
      i: "panels",
      b: "props",
      f: ["minSize", "maxSize", "defaultSize", "collapsible", "collapsedSize", "label"],
    });
  },
  pd: discover,
  cb: binding,
};

/**
 * `<wui-splitter>`: Splitter, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSplitterElement extends WuiElement<WuiSplitterEventMap> {
  static override readonly family: Family = family;

  /** `"horizontal"` sets the panels side by side; `"vertical"`, one above the other. */
  declare orientation: SplitterOrientation;

  /**
   * The sizes now: setting it changes it without an event. Its attribute `sizes` is where it
   * starts (the sizes at first, in percent, one per panel. Without them, or when the number of
   * panels changes, each panel takes its `defaultSize` and the rest share what is left evenly).
   */
  declare sizes: readonly number[];
}

/** Registers `<wui-splitter>`; safe to call more than once. */
export function defineSplitter(): void {
  define("wui-splitter", WuiSplitterElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-splitter": WuiSplitterElement;
  }
}
