// Generated from packages/core/src/blueprint/components/empty-state.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 9905cc998c259655
import { semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-empty-state>` and its parts dispatch. */
export interface WuiEmptyStateEventMap extends HTMLElementEventMap {}

/** EmptyState's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "empty-state",
  root: {
    n: "EmptyState",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", undefined, 1] },
        (node: Element) => {
          w(x, node, { attributes: semanticPart("empty-state", "root", {} as never) }, [
            "wui-empty-state",
            !((x.p("size") as unknown) === "md")
              ? x.p("size") === undefined || x.p("size") === null
                ? undefined
                : `wui-empty-state--${x.p("size")}`
              : undefined,
            (x.p("orientation") as unknown) === "horizontal"
              ? "wui-empty-state--horizontal"
              : undefined,
          ]);
        },
        (pl: Place) => {
          if (slotted(x, "illustration")) {
            el(
              x,
              pl,
              "3",
              { m: ["div"], sl: ["illustration"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-empty-state__illustration"]);
              },
              (pl: Place) => {
                slot(x, pl, "illustration");
              },
            );
          } else {
          }
          if (slotted(x, "icon")) {
            el(
              x,
              pl,
              "6",
              { m: ["div"], sl: ["icon"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-empty-state__icon"]);
              },
              (pl: Place) => {
                slot(x, pl, "icon");
              },
            );
          } else {
          }
          el(
            x,
            pl,
            "8",
            { m: ["div"], sl: ["action"] },
            (node: Element) => {
              w(x, node, undefined, ["wui-empty-state__body"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "9",
                { m: ["h3"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-empty-state__title"]);
                },
                (pl: Place) => {
                  text(x, pl, "10", x.p("title"));
                },
              );
              if (x.p("description") !== undefined) {
                el(
                  x,
                  pl,
                  "12",
                  { m: ["p"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-empty-state__description"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "13", x.p("description"));
                  },
                );
              } else {
              }
              if (slotted(x, "action")) {
                el(
                  x,
                  pl,
                  "15",
                  { m: ["div"], sl: ["action"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-empty-state__action"]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "action");
                  },
                );
              } else {
              }
            },
          );
        },
      );
    },
    p: { title: [2], description: [2], size: [2, "md"], orientation: [2, "vertical"] },
    sl: {
      illustration: [["div", undefined, 1]],
      icon: [["div", undefined, 1]],
      action: [["div", undefined, 1]],
    },
  },
  k: [],
  al: { title: "emptyStateTitle" },
};

/**
 * `<wui-empty-state>`: EmptyState, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiEmptyStateElement extends WuiElement<WuiEmptyStateEventMap> {
  static override readonly family: Family = family;

  /** Its heading. */
  declare emptyStateTitle: string;

  /** Text under the title. */
  declare description: string | undefined;

  /** Its scale. */
  declare size: "sm" | "md" | "lg";

  /** Whether the pieces stack or sit side by side. */
  declare orientation: "vertical" | "horizontal";
}

/** Registers `<wui-empty-state>`; safe to call more than once. */
export function defineEmptyState(): void {
  define("wui-empty-state", WuiEmptyStateElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-empty-state": WuiEmptyStateElement;
  }
}
