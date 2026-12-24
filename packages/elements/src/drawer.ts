// Generated from packages/core/src/blueprint/components/drawer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3a394bd7f7aa9ea2
import { type DrawerSide, dialogStrings, readDirection } from "@weiui/core";
import { createDrawerController } from "@weiui/core/controllers";
import { ask } from "./runtime/asks.js";
import { checks } from "./runtime/checks.js";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { focus } from "./runtime/focus.js";
import { closeIcon } from "./runtime/glyphs.js";
import { unanchoredLayer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale, reducedMotion } from "./runtime/provided.js";
import { advance, el, make, slot, slotted } from "./runtime/render.js";

/** The events `<wui-drawer>` and its parts dispatch. */
export interface WuiDrawerEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * DrawerContent asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
  /**
   * DrawerContent asks before Escape closes it, dispatched on its element with the DOM event as
   * its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "escape-key-down": CustomEvent<KeyboardEvent>;
}

/** Drawer's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "drawer",
  root: {
    n: "Drawer",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: {
      side: [2, "right"],
      id: [2],
      defaultOpen: [1, false, undefined, "open"],
      modal: [1, true],
    },
    sl: { default: [] },
  },
  parts: {
    trigger: {
      n: "DrawerTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), [], { d: { type: "button" } });
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      b: [[checks, { c: { name: "DrawerTrigger", visible: "DrawerTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    content: {
      n: "DrawerContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "4",
          { m: ["dialog", "content", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getContentProps?.({ onEscapeKeyDown: ask(x, "escape-key-down") }),
              [
                "wui-drawer",
                (x.c.getSide?.() as unknown) === "left" ? "wui-drawer--left" : undefined,
                (x.c.getSide?.() as unknown) === "right" ? "wui-drawer--right" : undefined,
                (x.c.getSide?.() as unknown) === "top" ? "wui-drawer--top" : undefined,
                (x.c.getSide?.() as unknown) === "bottom" ? "wui-drawer--bottom" : undefined,
                (x.c.getSide?.() as unknown) === "start" ? "wui-drawer--start" : undefined,
                (x.c.getSide?.() as unknown) === "end" ? "wui-drawer--end" : undefined,
              ],
              {
                d: { tabindex: "-1" },
                s: {
                  transition: (x.c.getState?.().dragOffset as unknown) === 0 ? undefined : "none",
                },
              },
            );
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
          unanchoredLayer,
          {
            mo: (x: X) => x.c.isModal?.(),
            ls: (x: X) => x.c.isModal?.(),
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
            ak: "escape-key-down",
            bd: "overlay",
            bp: (x: X) => x.c.getOverlayProps?.(),
            bc: "wui-drawer-overlay",
            f: {},
          },
        ],
        [focus, { t: (x: X) => x.c.isModal?.() }],
        [outsidePress, { i: () => [], k: "interact-outside" }],
        [effects, [{ r: (x: X) => x.c.isOpen?.(), run: (x: X) => x.so("opened", true) }]],
        [checks, { c: { overlay: ["Drawer"] } }],
      ],
      when: (x: X) =>
        x.c.isOpen?.() || (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()),
      sl: { default: [["dialog", "content", 1]] },
    },
    header: {
      n: "DrawerHeader",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["div", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-drawer__header"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", undefined, 1]] },
    },
    footer: {
      n: "DrawerFooter",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "8",
          { m: ["div", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-drawer__footer"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", undefined, 1]] },
    },
    close: {
      n: "DrawerClose",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["button", "close", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getCloseProps?.({ label: slotted(x, "default") ? null : undefined }),
              [],
            );
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "12", () => closeIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
      },
      b: [[checks, { c: { name: "DrawerClose", visible: "DrawerClose" } }]],
      sl: { default: [["button", "close", 1]] },
    },
  },
  k: ["close", "content", "footer", "header", "trigger"],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createDrawerController({
      side: () => x.p("side"),
      swipeable: () => !reducedMotion(),
      direction: readDirection,
      id: x.s.id(),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      strings: () => dialogStrings,
      ignoreHandledEscape: true,
      modal: () => x.p("modal"),
      outsideInteraction: "reported",
      locale: () => locale(x.s.h),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-drawer>`: Drawer, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiDrawerElement extends WuiElement<WuiDrawerEventMap> {
  static override readonly family: Family = family;

  declare side: DrawerSide;

  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it.
   */
  declare modal: boolean;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-drawer>`; safe to call more than once. */
export function defineDrawer(): void {
  define("wui-drawer", WuiDrawerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-drawer": WuiDrawerElement;
  }
}
