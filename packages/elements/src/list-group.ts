// Generated from packages/core/src/blueprint/components/list-group.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 759cbeb3b96c1cad
import { createListGroupController } from "@weiui/core/controllers";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { binding } from "./runtime/models.js";
import { el, hide, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-list-group>` and its parts dispatch. */
export interface WuiListGroupEventMap extends HTMLElementEventMap {}

/** ListGroup's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "list-group",
  root: {
    n: "ListGroup",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-list-group"]);
        },
        (pl: Place) => {
          if (slotted(x, "label") || x.p("label") !== undefined) {
            el(
              x,
              pl,
              "3",
              { m: ["div", "label"], sl: ["label"] },
              (node: Element) => {
                w(x, node, x.c.getLabelProps?.(), ["wui-list-group__label"]);
              },
              (pl: Place) => {
                slot(x, pl, "label", (pl: Place) => {
                  text(x, pl, "5", x.p("label"));
                });
              },
            );
          } else {
            hide(x, [["div", "label"]]);
          }
          el(
            x,
            pl,
            "6",
            { m: ["div", "items"], sl: ["default"] },
            (node: Element) => {
              w(x, node, x.c.getItemsProps?.(), ["wui-list-group__items"]);
            },
            (pl: Place) => {
              slot(x, pl, "default", undefined, 1);
            },
          );
        },
      );
    },
    p: { id: [2], label: [2, undefined, ["div", "label"]] },
    sl: {
      label: [
        ["div", "label"],
        ["div", "root", 1],
      ],
      default: [
        ["div", "items"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "label"],
      ["div", "items"],
    ],
  },
  k: ["items", "label", "root"],
  ctl: (x: X) =>
    createListGroupController({
      id: x.s.id(),
      labelled: () => slotted(x, "label") || x.p("label") !== undefined,
    } as never),
  cb: binding,
};

/**
 * `<wui-list-group>`: ListGroup, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiListGroupElement extends WuiElement<WuiListGroupEventMap> {
  static override readonly family: Family = family;

  /**
   * The name over the items, theirs for a screen reader too; the `label` slot can stand in for it
   * (a Heading).
   */
  declare label: string | undefined;
}

/** Registers `<wui-list-group>`; safe to call more than once. */
export function defineListGroup(): void {
  define("wui-list-group", WuiListGroupElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-list-group": WuiListGroupElement;
  }
}
