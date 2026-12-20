// Generated from packages/core/src/blueprint/components/tabs.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 620f392f0dc04956
import type { TabsActivationMode, TabsOrientation } from "@weiui/core";
import { createTabsController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { attr, define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, slot } from "./runtime/render.js";

/** The events `<wui-tabs>` and its parts dispatch. */
export interface WuiTabsEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
}

/** Tabs's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "tabs",
  root: {
    n: "Tabs",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-tabs"]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      defaultValue: [2, undefined, undefined, "value"],
      orientation: [2, "horizontal"],
      loop: [1, true],
      activationMode: [2, "automatic"],
    },
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    list: {
      n: "TabsList",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["div", "list", 1] },
          (node: Element) => {
            w(x, node, x.c.getListProps?.(), ["wui-tabs__list"], {
              d: {
                "aria-label": attr(x, "aria-label") ?? attr(x, "aria-label", 1),
                "aria-labelledby":
                  attr(x, "aria-labelledby") ??
                  (attr(x, "aria-label") !== undefined ? undefined : attr(x, "aria-labelledby", 1)),
                "aria-describedby": attr(x, "aria-describedby") ?? attr(x, "aria-describedby", 1),
              },
            });
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "list", 1]] },
    },
    trigger: {
      n: "TabsTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "5",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(x.p("value"), x.p("disabled")), ["wui-tabs__trigger"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { value: [2], disabled: [1, false] },
      b: [
        [checks, { c: { name: "TabsTrigger", visible: "TabsTrigger" } }],
        [unique, ["Tabs", "TabsTrigger"]],
      ],
      sl: { default: [["button", "trigger", 1]] },
    },
    content: {
      n: "TabsContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "7",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(x.p("value")), ["wui-tabs__content"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { value: [2] },
      sl: { default: [["div", "content", 1]] },
    },
  },
  k: ["content", "list", "root", "trigger"],
  models: { value: [2, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"] },
  ctl: (x: X) =>
    createTabsController({
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      orientation: () => x.p("orientation"),
      loop: () => x.p("loop"),
      activationMode: () => x.p("activationMode"),
    } as never),
  pd: discover,
  cb: binding,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-tabs>`: Tabs, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiTabsElement extends WuiElement<WuiTabsEventMap> {
  static override readonly family: Family = family;

  declare orientation: TabsOrientation;

  /** Whether the arrow keys wrap from the last tab to the first and back. */
  declare loop: boolean;

  declare activationMode: TabsActivationMode;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-tabs>`; safe to call more than once. */
export function defineTabs(): void {
  define("wui-tabs", WuiTabsElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tabs": WuiTabsElement;
  }
}
