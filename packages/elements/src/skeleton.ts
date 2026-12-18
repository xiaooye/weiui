// Generated from packages/core/src/blueprint/components/skeleton.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated a79531ed9037216f
import { cssLength } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { range } from "./runtime/expr.js";
import { it } from "./runtime/item.js";
import { el, list, slot, unslot } from "./runtime/render.js";

/** The events `<wui-skeleton>` and its parts dispatch. */
export interface WuiSkeletonEventMap extends HTMLElementEventMap {}

/** Skeleton's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "skeleton",
  root: {
    n: "Skeleton",
    r: (x: X, pl: Place) => {
      if (!x.p("visible")) {
        slot(x, pl, "default", undefined, 1);
      } else {
        const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
          for (const v of list(of)) {
            const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["line", v]]));
            const k1 = JSON.stringify(it(x1, "line"));
            el(x1, pl, `${k}.${k1}.4`, { m: ["div"] }, (node: Element) => {
              w(
                x1,
                node,
                undefined,
                [
                  "wui-skeleton",
                  (x1.p("variant") as unknown) === "text" ? "wui-skeleton--text" : undefined,
                  (x1.p("variant") as unknown) === "circle" ? "wui-skeleton--circle" : undefined,
                ],
                {
                  a: { "aria-hidden": "true" },
                  s: {
                    "inline-size": cssLength(x1.p("width") as never),
                    "block-size": cssLength(x1.p("height") as never),
                  },
                },
              );
            });
          }
        };
        each1(x, pl, "3", range(x.p("count")));
        unslot(x, ["default"]);
      }
    },
    p: { variant: [2, "rect"], visible: [1, true], width: [6], height: [6], count: [4, 1] },
    sl: { default: [] },
  },
  k: [],
};

/**
 * `<wui-skeleton>`: Skeleton, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSkeletonElement extends WuiElement<WuiSkeletonEventMap> {
  static override readonly family: Family = family;

  /** Its shape. */
  declare variant: "text" | "circle" | "rect";

  /** Shown while on; the content stands in its place once it is off. */
  declare visible: boolean;

  /** Its inline size: any CSS length, or a number of pixels. */
  declare width: string | number | undefined;

  /** Its block size: any CSS length, or a number of pixels. */
  declare height: string | number | undefined;

  /** How many blocks, one above another. */
  declare count: number;
}

/** Registers `<wui-skeleton>`; safe to call more than once. */
export function defineSkeleton(): void {
  define("wui-skeleton", WuiSkeletonElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-skeleton": WuiSkeletonElement;
  }
}
