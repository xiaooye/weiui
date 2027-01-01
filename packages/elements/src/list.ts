// Generated from packages/core/src/blueprint/components/list.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 80ee3cf315780d26
import { holdOrder, lastMove, listStrings, semanticPart } from "@weiui/core";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { hear, ls } from "./runtime/listens.js";
import { el, slot } from "./runtime/render.js";

/** The events `<wui-list>` and its parts dispatch. */
export interface WuiListEventMap extends HTMLElementEventMap {
  /**
   * List's `reorder`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  reorder: CustomEvent<unknown>;
}

/** List's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "list",
  root: {
    n: "List",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", undefined, 1] },
        (node: Element) => {
          w(x, node, { attributes: semanticPart("list", "root", {} as never) }, ["wui-list"], {
            d: { role: "list", "aria-label": x.p("label") },
          });
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { density: [2, "comfortable"], label: [2] },
    pv: ["density"],
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          {
            w: (x: X) => ls(x, "reorder"),
            run: (x: X) =>
              holdOrder(
                x.n.o as never,
                (() => x.emit("reorder", lastMove(x.n.o as never))) as never,
                listStrings.moved as never,
              ),
          },
        ],
      ],
    ],
    sl: { default: [["div", undefined, 1]] },
  },
  k: [],
  h: hear,
};

/**
 * `<wui-list>`: List, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiListElement extends WuiElement<WuiListEventMap> {
  static override readonly family: Family = family;

  /**
   * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
   * beside two lines, `relaxed` for longer text beside a picture, level with its top.
   */
  declare density: "dense" | "comfortable" | "relaxed";

  /** What the items are, for a screen reader. */
  declare label: string | undefined;
}

/** Registers `<wui-list>`; safe to call more than once. */
export function defineList(): void {
  define("wui-list", WuiListElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-list": WuiListElement;
  }
}
