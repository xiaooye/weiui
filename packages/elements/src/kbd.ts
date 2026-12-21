// Generated from packages/core/src/blueprint/components/kbd.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4e604ea48deee13c
import { formatFor, formatShortcut, kbdStrings, semanticPart } from "@weiui/core";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { locale, platform } from "./runtime/provided.js";
import { el, slot, text, unslot } from "./runtime/render.js";

/** The events `<wui-kbd>` and its parts dispatch. */
export interface WuiKbdEventMap extends HTMLElementEventMap {}

/** Kbd's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "kbd",
  root: {
    n: "Kbd",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["kbd", undefined, 1] },
        (node: Element) => {
          w(x, node, { attributes: semanticPart("kbd", "root", {} as never) }, ["wui-kbd"], {
            fa: 1,
          });
        },
        (pl: Place) => {
          if (x.p("shortcut") !== undefined) {
            el(
              x,
              pl,
              "3",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                text(
                  x,
                  pl,
                  "4",
                  (
                    formatShortcut(
                      x.p("shortcut") as never,
                      platform() as never,
                      kbdStrings as never,
                      formatFor(locale(x.s.h)) as never,
                    ) as unknown as Dyn
                  )?.text,
                );
              },
            );
            el(
              x,
              pl,
              "5",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-sr-only"]);
              },
              (pl: Place) => {
                text(
                  x,
                  pl,
                  "6",
                  (
                    formatShortcut(
                      x.p("shortcut") as never,
                      platform() as never,
                      kbdStrings as never,
                      formatFor(locale(x.s.h)) as never,
                    ) as unknown as Dyn
                  )?.label,
                );
              },
            );
            unslot(x, ["default"]);
          } else {
            slot(x, pl, "default", undefined, 1);
          }
        },
      );
    },
    p: { shortcut: [2] },
    o: ["kbd", undefined, 1],
    sl: { default: [["kbd", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-kbd>`: Kbd, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiKbdElement extends WuiElement<WuiKbdEventMap> {
  static override readonly family: Family = family;

  /**
   * A shortcut to show, as `"mod+k"` or `"shift+?"`: `mod` is ⌘ on Apple platforms and Ctrl
   * elsewhere, decided on the client once hydrated. A reader hears every key by name. Without it,
   * the content is shown as it is.
   */
  declare shortcut: string | undefined;
}

/** Registers `<wui-kbd>`; safe to call more than once. */
export function defineKbd(): void {
  define("wui-kbd", WuiKbdElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-kbd": WuiKbdElement;
  }
}
