// Generated from packages/core/src/blueprint/components/dialog.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8ae36184adf3dfa6
import { afterExit, dialogStrings, keepShellDock, watchSheetDrag } from "@weiui/core";
import { createDialogController } from "@weiui/core/controllers";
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
import { locale } from "./runtime/provided.js";
import { advance, el, make, slot, slotted } from "./runtime/render.js";

/** The events `<wui-dialog>` and its parts dispatch. */
export interface WuiDialogEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * DialogContent asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
  /**
   * DialogContent asks before Escape closes it, dispatched on its element with the DOM event as
   * its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "escape-key-down": CustomEvent<KeyboardEvent>;
}

/** Dialog's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "dialog",
  root: {
    n: "Dialog",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: { modal: [1, true], id: [2], defaultOpen: [1, false, undefined, "open"] },
    sl: { default: [] },
  },
  parts: {
    trigger: {
      n: "DialogTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), ["wui-dialog__trigger"], { d: { type: "button" } });
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      b: [[checks, { c: { name: "DialogTrigger", visible: "DialogTrigger" } }]],
      sl: { default: [["button", "trigger", 1]] },
    },
    content: {
      n: "DialogContent",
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
              x.c.getContentProps?.({
                modal: x.c.isModal?.() && !x.p("keepDock"),
                onEscapeKeyDown: ask(x, "escape-key-down"),
              }),
              [
                "wui-dialog__content",
                (x.p("tone") as unknown) === "dark" ? "dark" : undefined,
                (
                  {
                    sm: "wui-dialog__content--sm",
                    md: "wui-dialog__content--md",
                    lg: "wui-dialog__content--lg",
                    full: "wui-dialog__content--full",
                    screen: "wui-dialog__content--screen",
                  } as Record<string, string>
                )[String(x.p("size") ?? "md")],
                ({ top: "wui-dialog__content--top" } as Record<string, string>)[
                  String(x.p("placement") ?? "center")
                ],
              ],
              { d: { tabindex: "-1" } },
            );
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: {
        tone: [2],
        keepDock: [1, false],
        swipeable: [1, true],
        size: [2, "md"],
        placement: [2, "center"],
        to: [2, "body"],
        inline: [1, false],
      },
      rf: [["content", 0]],
      b: [
        [
          unanchoredLayer,
          {
            mo: (x: X) => x.c.isModal?.() && !x.p("keepDock"),
            ls: (x: X) => x.c.isModal?.(),
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
            ak: "escape-key-down",
            bd: "overlay",
            bp: (x: X) => x.c.getOverlayProps?.(),
            bc: "wui-dialog__overlay",
            f: {},
          },
        ],
        [focus, { t: (x: X) => x.c.isModal?.() && !x.p("keepDock") }],
        [outsidePress, { i: () => [], k: "interact-outside" }],
        [
          effects,
          [
            {
              w: (x: X) => x.c.isOpen?.() && x.p("keepDock"),
              run: (x: X) => keepShellDock(x.n.o as never),
            },
            {
              w: (x: X) =>
                x.c.isOpen?.() && (x.p("size") as unknown) === "screen" && x.p("swipeable"),
              run: (x: X) =>
                watchSheetDrag(x.n.o as never, ((...a: unknown[]) => x.c.close?.(...a)) as never),
            },
            {
              r: (x: X) =>
                x.c.isOpen?.() &&
                ((x.p("size") as unknown) === "screen" || (x.p("placement") as unknown) === "top"),
              run: (x: X) => x.so("opened", true),
            },
            {
              w: (x: X) =>
                ((x.p("size") as unknown) === "screen" ||
                  (x.p("placement") as unknown) === "top") &&
                (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()) &&
                !x.c.isOpen?.(),
              run: (x: X) => afterExit(x.n.o as never, (() => x.so("opened", false)) as never),
            },
          ],
        ],
        [checks, { c: { overlay: ["Dialog", "DialogTitle"] } }],
      ],
      when: (x: X) =>
        x.c.isOpen?.() ||
        (((x.p("size") as unknown) === "screen" || (x.p("placement") as unknown) === "top") &&
          (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.())),
      sl: { default: [["dialog", "content", 1]] },
    },
    overlay: {
      n: "DialogOverlay",
      r: (x: X, pl: Place) => {
        el(x, pl, "6", { m: ["div", "overlay", 1] }, (node: Element) => {
          w(x, node, x.c.getOverlayProps?.(), ["wui-dialog__overlay"]);
        });
      },
    },
    title: {
      n: "DialogTitle",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "7",
          { m: ["h2", "title", 1] },
          (node: Element) => {
            w(x, node, x.c.getTitleProps?.(), ["wui-dialog__title"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["h2", "title", 1]] },
    },
    description: {
      n: "DialogDescription",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "9",
          { m: ["p", "description", 1] },
          (node: Element) => {
            w(x, node, x.c.getDescriptionProps?.(), ["wui-dialog__description"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["p", "description", 1]] },
    },
    close: {
      n: "DialogClose",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "11",
          { m: ["button", "close", 1] },
          (node: Element) => {
            w(x, node, x.c.getCloseProps?.({ label: slotted(x, "default") ? null : undefined }), [
              "wui-dialog__close",
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "13", () => closeIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
      },
      b: [[checks, { c: { name: "DialogClose", visible: "DialogClose" } }]],
      sl: { default: [["button", "close", 1]] },
    },
  },
  k: ["close", "content", "description", "overlay", "title", "trigger"],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createDialogController({
      modal: () => x.p("modal"),
      outsideInteraction: "reported",
      id: x.s.id(),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      locale: () => locale(x.s.h),
      strings: () => dialogStrings,
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-dialog>`: Dialog, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiDialogElement extends WuiElement<WuiDialogEventMap> {
  static override readonly family: Family = family;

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

/** Registers `<wui-dialog>`; safe to call more than once. */
export function defineDialog(): void {
  define("wui-dialog", WuiDialogElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-dialog": WuiDialogElement;
  }
}
