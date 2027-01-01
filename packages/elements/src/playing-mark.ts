// Generated from packages/core/src/blueprint/components/playing-mark.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated e6eb3b05b02d90fc
import { semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el } from "./runtime/render.js";

/** The events `<wui-playing-mark>` and its parts dispatch. */
export interface WuiPlayingMarkEventMap extends HTMLElementEventMap {}

/** PlayingMark's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "playing-mark",
  root: {
    n: "PlayingMark",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["span", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("playing-mark", "root", {} as never) },
            ["wui-playing-mark"],
            { a: { "data-paused": x.p("paused") ? "" : undefined, "aria-hidden": "true" } },
          );
        },
        (pl: Place) => {
          el(x, pl, "2", { m: ["span"] });
          el(x, pl, "3", { m: ["span"] });
          el(x, pl, "4", { m: ["span"] });
        },
      );
    },
    p: { paused: [1, false] },
  },
  k: [],
};

/**
 * `<wui-playing-mark>`: PlayingMark, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiPlayingMarkElement extends WuiElement<WuiPlayingMarkEventMap> {
  static override readonly family: Family = family;

  /** Whether it stands still. */
  declare paused: boolean;
}

/** Registers `<wui-playing-mark>`; safe to call more than once. */
export function definePlayingMark(): void {
  define("wui-playing-mark", WuiPlayingMarkElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-playing-mark": WuiPlayingMarkElement;
  }
}
