// Generated from packages/core/src/blueprint/components/code.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3338a40abacde987
import { semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, slot } from "./runtime/render.js";

/** The events `<wui-code>` and its parts dispatch. */
export interface WuiCodeEventMap extends HTMLElementEventMap {}

/** Code's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "code",
  root: {
    n: "Code",
    r: (x: X, pl: Place) => {
      if (x.p("inline")) {
        el(
          x,
          pl,
          "2",
          { m: ["code", undefined, 1] },
          (node: Element) => {
            w(x, node, { attributes: semanticPart("code", "root", {} as never) }, ["wui-code"], {
              fa: 1,
            });
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      } else {
        el(
          x,
          pl,
          "4",
          { m: ["pre", undefined, 1] },
          (node: Element) => {
            w(x, node, { attributes: semanticPart("code", "root", {} as never) }, [
              "wui-code-block",
            ]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "5",
              { m: ["code"], sl: ["default"], r: "code" },
              (node: Element) => {
                w(x, node, undefined, [], { fa: 1 });
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          },
        );
      }
    },
    p: { inline: [1, true] },
    o: ["code", undefined, 1],
    fw: ["code"],
    rf: [
      ["code", 0],
      ["code", ["code"]],
    ],
    sl: { default: [["code", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-code>`: Code, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiCodeElement extends WuiElement<WuiCodeEventMap> {
  static override readonly family: Family = family;

  /** Inline in the text; off, a block (`pre`) of its own. */
  declare inline: boolean;
}

/** Registers `<wui-code>`; safe to call more than once. */
export function defineCode(): void {
  define("wui-code", WuiCodeElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-code": WuiCodeElement;
  }
}
