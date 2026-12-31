// Generated from packages/core/src/blueprint/components/collapse.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated cd74d4a19295822e
import { semanticPart, settleCollapse } from "@weiui/core";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, slot, unslot } from "./runtime/render.js";

/** The events `<wui-collapse>` and its parts dispatch. */
export interface WuiCollapseEventMap extends HTMLElementEventMap {}

/** Collapse's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "collapse",
  root: {
    n: "Collapse",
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
            {
              attributes: semanticPart("collapse", "root", {
                state: x.p("open") ? "open" : "closed",
              } as never),
            },
            ["wui-collapse"],
            { a: { inert: !x.p("open") } },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div"], sl: ["default"] },
            (node: Element) => {
              w(x, node, undefined, ["wui-collapse__content"]);
            },
            (pl: Place) => {
              if (x.p("open") || (x.n.v.has("opened") ? x.n.v.get("opened") : x.p("open"))) {
                slot(x, pl, "default", undefined, 1);
              } else {
                unslot(x, ["default"]);
              }
            },
          );
        },
      );
    },
    p: { open: [1, false], maxAnimated: [4, 240] },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => x.p("open"),
            run: (x: X) => settleCollapse(x.n.o as never, x.p("maxAnimated") as never),
          },
          { r: (x: X) => x.p("open"), run: (x: X) => x.so("opened", true) },
        ],
      ],
    ],
    sl: { default: [["div", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-collapse>`: Collapse, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiCollapseElement extends WuiElement<WuiCollapseEventMap> {
  static override readonly family: Family = family;

  /** Whether what it holds shows. */
  declare open: boolean;

  /**
   * The tallest content it moves for, in pixels: taller, it opens and closes at once, since more
   * of the page would move than an eye can follow.
   */
  declare maxAnimated: number;
}

/** Registers `<wui-collapse>`; safe to call more than once. */
export function defineCollapse(): void {
  define("wui-collapse", WuiCollapseElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-collapse": WuiCollapseElement;
  }
}
