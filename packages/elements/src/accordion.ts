// Generated from packages/core/src/blueprint/components/accordion.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 81e665e410a869d4
import type { AccordionType } from "@weiui/core";
import { createAccordionController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { chevronDownIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { advance, el, make, slot } from "./runtime/render.js";
import { syncs } from "./runtime/syncs.js";

/** The events `<wui-accordion>` and its parts dispatch. */
export interface WuiAccordionEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<readonly string[]>;
}

/** Accordion's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "accordion",
  root: {
    n: "Accordion",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-accordion"]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { id: [2], type: [2, "single"], defaultValue: [8, undefined, undefined, "value"] },
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    item: {
      n: "AccordionItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["div", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.p("value"), x.p("disabled")), ["wui-accordion__item"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { value: [2], disabled: [1, false], open: [1] },
      pv: ["value", "disabled"],
      b: [
        [syncs, [["setItemOpen", (x: X) => [x.p("value"), x.p("open")], 1]]],
        [unique, ["Accordion", "AccordionItem"]],
      ],
      sl: { default: [["div", "item", 1]] },
    },
    trigger: {
      n: "AccordionTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "5",
          { t: (x: X) => `h${x.p("headingLevel") ?? ""}`, m: ["h{headingLevel}"], ho: 1 },
          undefined,
          (pl: Place) => {
            el(
              x,
              pl,
              "6",
              { m: ["button", "trigger", 1] },
              (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getTriggerProps?.(it(x, "value"), x.p("disabled") ?? it(x, "disabled")),
                  ["wui-accordion__trigger"],
                );
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
                el(
                  x,
                  pl,
                  "8",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-accordion__icon"], {
                      a: { "aria-hidden": "true" },
                    });
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "9", () => chevronDownIcon(x.s.h.ownerDocument)),
                    );
                  },
                );
              },
            );
          },
        );
      },
      p: { disabled: [1], headingLevel: [4, 3] },
      w: "AccordionItem",
      b: [[checks, { c: { name: "AccordionTrigger", visible: "AccordionTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    content: {
      n: "AccordionContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(it(x, "value")), ["wui-accordion__content"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "11",
              { m: ["div"], sl: ["default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-accordion__content-inner"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          },
        );
      },
      w: "AccordionItem",
      sl: { default: [["div", "content", 1]] },
    },
  },
  k: ["content", "item", "root", "trigger"],
  models: { value: [8, "value-change", (x: X) => x.c.getState?.().expanded, "defaultValue"] },
  ctl: (x: X) =>
    createAccordionController({
      id: x.s.id(),
      type: () => x.p("type"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      closedContent: "inert",
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-accordion>`: Accordion, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiAccordionElement extends WuiElement<WuiAccordionEventMap> {
  static override readonly family: Family = family;

  /** How many items may be open at once. */
  declare type: AccordionType;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: readonly string[];
}

/** Registers `<wui-accordion>`; safe to call more than once. */
export function defineAccordion(): void {
  define("wui-accordion", WuiAccordionElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-accordion": WuiAccordionElement;
  }
}
