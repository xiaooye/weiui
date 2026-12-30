// Generated from packages/core/src/blueprint/components/tooltip.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 9b849c5814923168
import { afterExit } from "@weiui/core";
import { createTooltipController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import { attr, define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { documentKeys } from "./runtime/keys.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { el, slot } from "./runtime/render.js";

/** The events `<wui-tooltip>` and its parts dispatch. */
export interface WuiTooltipEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
}

/** Tooltip's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "tooltip",
  root: {
    n: "Tooltip",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: {
      id: [2],
      openDelay: [4],
      closeDelay: [4, 150],
      defaultOpen: [1, false, undefined, "open"],
      side: [2, "top"],
      align: [2, "center"],
      offset: [4, 8],
    },
    b: [
      [documentKeys, { w: (x: X) => x.c.isOpen?.(), c: "documentKeyDown" }],
      [dispose, "cancelPending"],
    ],
    sl: { default: [] },
  },
  parts: {
    trigger: {
      n: "TooltipTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { t: 0, m: ["*", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.({ describedBy: attr(x, "aria-describedby") }), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      b: [[checks, { c: { trigger: true } }]],
      sl: { default: [["*", "trigger", 1]] },
    },
    content: {
      n: "TooltipContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "4",
          { m: ["span", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(), ["wui-tooltip__content"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { to: [2, "body"], inline: [1, false] },
      rf: [["content", 0]],
      b: [
        [
          layer,
          {
            a: 1,
            sf: (x: X) => x.s.p(x.s.r, "side"),
            af: (x: X) => x.s.p(x.s.r, "align"),
            ff: (x: X) => x.s.p(x.s.r, "offset"),
          },
        ],
        [
          effects,
          [
            { r: (x: X) => x.c.isOpen?.(), run: (x: X) => x.so("opened", true) },
            {
              w: (x: X) =>
                (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()) && !x.c.isOpen?.(),
              run: (x: X) => afterExit(x.n.o as never, (() => x.so("opened", false)) as never),
            },
          ],
        ],
        [checks, { c: { overlay: ["Tooltip"] } }],
      ],
      when: (x: X) =>
        x.c.isOpen?.() || (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()),
      sl: { default: [["span", "content", 1]] },
    },
    arrow: {
      n: "TooltipArrow",
      r: (x: X, pl: Place) => {
        el(x, pl, "6", { m: ["span", "arrow", 1] }, (node: Element) => {
          w(x, node, x.c.getArrowProps?.(), ["wui-tooltip__arrow"], {
            a: { "data-arrow-size": x.p("size") },
          });
        });
      },
      p: { size: [4, 8] },
    },
  },
  k: ["arrow", "content", "trigger"],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createTooltipController({
      id: x.s.id(),
      openDelay: () => x.p("openDelay"),
      closeDelay: () => x.p("closeDelay"),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      group: ctx(x, "wui-tooltip-provider"),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-tooltip>`: Tooltip, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiTooltipElement extends WuiElement<WuiTooltipEventMap> {
  static override readonly family: Family = family;

  /**
   * Milliseconds between the ask to open (hover, focus) and the opening. While it is nothing, the
   * group's (`group.openDelay()`), else none.
   */
  declare openDelay: number | undefined;

  /**
   * Milliseconds between the ask to close (leave, blur) and the closing: the time a pointer has
   * to cross from the trigger onto the tooltip, which stays while it is hovered (WCAG 1.4.13).
   */
  declare closeDelay: number;

  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  declare side: "top" | "bottom" | "start" | "end" | "left" | "right";

  /** Where it lines up along that side. */
  declare align: "start" | "center" | "end";

  /** The gap between the trigger and it, in pixels. */
  declare offset: number;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (whether it starts open, while no owner holds its state).
   */
  declare open: boolean;
}

/** Registers `<wui-tooltip>`; safe to call more than once. */
export function defineTooltip(): void {
  define("wui-tooltip", WuiTooltipElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tooltip": WuiTooltipElement;
  }
}
