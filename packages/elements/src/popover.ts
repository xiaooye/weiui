// Generated from packages/core/src/blueprint/components/popover.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated cf76d51a6979e88c
import { afterExit, popoverStrings } from "@weiui/core";
import { createPopoverController } from "@weiui/core/controllers";
import { ask } from "./runtime/asks.js";
import { checks } from "./runtime/checks.js";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { focus } from "./runtime/focus.js";
import { closeIcon } from "./runtime/glyphs.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { outsidePress, scrollOutside } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { advance, el, make, slot, slotted } from "./runtime/render.js";

/** The events `<wui-popover>` and its parts dispatch. */
export interface WuiPopoverEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * PopoverContent asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
  /**
   * PopoverContent asks before Escape closes it, dispatched on its element with the DOM event as
   * its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "escape-key-down": CustomEvent<KeyboardEvent>;
  /**
   * PopoverContent asks before focus moves in as it opens, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "open-auto-focus": CustomEvent<Event>;
  /**
   * PopoverContent asks before focus moves back as it closes, dispatched on its element with the
   * DOM event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "close-auto-focus": CustomEvent<Event>;
}

/** Popover's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "popover",
  root: {
    n: "Popover",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: {
      modal: [1, false],
      stickyOnScroll: [1, false],
      id: [2],
      defaultOpen: [1, false, undefined, "open"],
      side: [2, "bottom"],
      align: [2, "start"],
      offset: [4, 8],
      collisionPadding: [4, 8],
    },
    sl: { default: [] },
  },
  parts: {
    trigger: {
      n: "PopoverTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), ["wui-popover__trigger"], {
              d: { type: "button" },
            });
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      b: [[checks, { c: { name: "PopoverTrigger", visible: "PopoverTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    content: {
      n: "PopoverContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "4",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.({ onEscapeKeyDown: ask(x, "escape-key-down") }), [
              "wui-popover__content",
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["content", 0]],
      b: [
        [
          layer,
          {
            a: 1,
            sf: (x: X) => x.s.p(x.s.r, "side"),
            af: (x: X) => x.s.p(x.s.r, "align"),
            ff: (x: X) => x.s.p(x.s.r, "offset"),
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
            ak: "escape-key-down",
            f: { ai: "open-auto-focus", ab: "close-auto-focus" },
          },
        ],
        [focus, { t: (x: X) => x.c.isModal?.() }],
        [outsidePress, { i: () => [], k: "interact-outside" }],
        [scrollOutside, { c: "scrollOutside" }],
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
        [checks, { c: { overlay: ["Popover"] } }],
      ],
      when: (x: X) =>
        x.c.isOpen?.() || (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()),
      sl: { default: [["div", "content", 1]] },
    },
    close: {
      n: "PopoverClose",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["button", "close", 1] },
          (node: Element) => {
            w(x, node, x.c.getCloseProps?.({ label: slotted(x, "default") ? null : undefined }), [
              "wui-popover__close",
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "8", () => closeIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
      },
      b: [[checks, { c: { name: "PopoverClose", visible: "PopoverClose" } }]],
      sl: { default: [["button", "close", 1]] },
    },
    arrow: {
      n: "PopoverArrow",
      r: (x: X, pl: Place) => {
        el(x, pl, "9", { m: ["span", "arrow", 1] }, (node: Element) => {
          w(x, node, x.c.getArrowProps?.(), ["wui-popover__arrow"], {
            a: { "data-arrow-size": x.p("size") },
          });
        });
      },
      p: { size: [4, 8] },
    },
  },
  k: ["arrow", "close", "content", "trigger"],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createPopoverController({
      modal: () => x.p("modal"),
      stickyOnScroll: () => x.p("stickyOnScroll"),
      id: x.s.id(),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      locale: () => locale(x.s.h),
      strings: () => popoverStrings,
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-popover>`: Popover, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiPopoverElement extends WuiElement<WuiPopoverEventMap> {
  static override readonly family: Family = family;

  /** Whether the popover is modal: the runtime traps focus in its content while it is open. */
  declare modal: boolean;

  /**
   * Whether the popover stays open while something it is not in scrolls. Off by default: such a
   * scroll moves the trigger, so the content would float in a stale place, and closes it instead.
   * For an owner that keeps the anchor in sync itself.
   */
  declare stickyOnScroll: boolean;

  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  declare side: "top" | "bottom" | "start" | "end" | "left" | "right";

  /** Where it lines up along that side. */
  declare align: "start" | "center" | "end";

  /** The gap between the trigger and it, in pixels. */
  declare offset: number;

  /** How close to the viewport's edges it may come where it is placed by measuring, in pixels. */
  declare collisionPadding: number;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-popover>`; safe to call more than once. */
export function definePopover(): void {
  define("wui-popover", WuiPopoverElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-popover": WuiPopoverElement;
  }
}
