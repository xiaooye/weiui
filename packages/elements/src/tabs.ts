// Generated from packages/core/src/blueprint/components/tabs.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated eacc813d066e092d
import { keepTabInView, type TabsActivationMode, type TabsOrientation } from "@weiui/core";
import { createTabsController } from "@weiui/core/controllers";
import { checks, unique } from "./runtime/checks.js";
import { effects } from "./runtime/effects.js";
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
          w(x, node, x.c.getRootProps?.(), [
            "wui-tabs",
            ({ plain: "wui-tabs--plain" } as Record<string, string>)[
              String(x.p("variant") ?? "segmented")
            ],
          ]);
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
      detached: [1, false],
      variant: [2, "segmented"],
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
            w(
              x,
              node,
              x.c.getListProps?.(),
              [
                "wui-tabs__list",
                (x.s.p(x.s.r, "variant") as unknown) === "plain"
                  ? "wui-tabs__list--plain"
                  : undefined,
                ({ scroll: "wui-tabs__list--scroll" } as Record<string, string>)[
                  String(x.p("overflow") ?? "wrap")
                ],
              ],
              {
                d: {
                  "aria-label": attr(x, "aria-label") ?? attr(x, "aria-label", 1),
                  "aria-labelledby":
                    attr(x, "aria-labelledby") ??
                    (attr(x, "aria-label") !== undefined
                      ? undefined
                      : attr(x, "aria-labelledby", 1)),
                  "aria-describedby": attr(x, "aria-describedby") ?? attr(x, "aria-describedby", 1),
                },
              },
            );
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { overflow: [2, "wrap"] },
      rf: [["list", 0]],
      b: [
        [
          effects,
          [
            {
              w: (x: X) => (x.p("overflow") as unknown) === "scroll",
              run: (x: X) => keepTabInView(x.n.o as never),
            },
          ],
        ],
      ],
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
            w(x, node, x.c.getTriggerProps?.(x.p("value"), x.p("disabled")), [
              "wui-tabs__trigger",
              (x.s.p(x.s.r, "variant") as unknown) === "plain"
                ? "wui-tabs__trigger--plain"
                : undefined,
              (x.p("padding") as unknown) === "none" ? "wui-p-0" : undefined,
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { padding: [2], value: [2], disabled: [1, false] },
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
            w(x, node, x.c.getContentProps?.(x.p("value")), [
              "wui-tabs__content",
              (x.s.p(x.s.r, "variant") as unknown) === "plain"
                ? "wui-tabs__content--plain"
                : undefined,
              (x.p("padding") as unknown) === "none" ? "wui-p-0" : undefined,
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { padding: [2], value: [2] },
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
      detached: () => x.p("detached"),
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

  /** What the tabs show is elsewhere on the page: they name no panel of their own. */
  declare detached: boolean;

  /**
   * @remarks `segmented`: tabs in a tray, the selected one raised. `plain`: words alone, the
   * selected one darker and bolder, with its panel right under them, unpadded and as tall as the
   * space left.
   */
  declare variant: "segmented" | "plain";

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
