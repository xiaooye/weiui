// Generated from packages/core/src/blueprint/components/drawer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3532ebac47e1316a
import {
  afterExit,
  type DrawerAnchor,
  type DrawerDragFrom,
  type DrawerPlace,
  type DrawerSide,
  type DrawerSnap,
  dialogStrings,
  drawerStrings,
  type RoomSize,
  readDirection,
} from "@weiui/core";
import { createDrawerController } from "@weiui/core/controllers";
import { ask } from "./runtime/asks.js";
import { checks } from "./runtime/checks.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { focus } from "./runtime/focus.js";
import { chevronLeftIcon, closeIcon } from "./runtime/glyphs.js";
import { layer } from "./runtime/layer.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, make, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-drawer>` and its parts dispatch. */
export interface WuiDrawerEventMap extends HTMLElementEventMap {
  /** The snap a user asked for. Cancelable: preventing it keeps the snap as it was. */
  "snap-change": CustomEvent<DrawerSnap>;
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * Drawer's `dismissBlocked`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  dismissBlocked: CustomEvent<unknown>;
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
  /**
   * DrawerContent's `back`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  back: CustomEvent<unknown>;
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
      wide: [2],
      anchor: [18],
      anchorSide: [2, "bottom"],
      anchorAlign: [2, "end"],
      backOnDismiss: [1, true],
      dirty: [17, false],
      wideFrom: [2],
      snapPoints: [24],
      dragFrom: [2, "anywhere"],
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
      rf: [["trigger", 0]],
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
              x.c.getContentProps?.({
                titled: x.p("title") !== undefined,
                onBack: ls(x, "back") ? (d?: unknown) => x.emit("back", d) : undefined,
                onEscapeKeyDown: ask(x, "escape-key-down"),
              }),
              [
                "wui-drawer",
                (x.c.getSide?.() as unknown) === "left" ? "wui-drawer--left" : undefined,
                (x.c.getSide?.() as unknown) === "right" ? "wui-drawer--right" : undefined,
                (x.c.getSide?.() as unknown) === "top" ? "wui-drawer--top" : undefined,
                (x.c.getSide?.() as unknown) === "bottom" ? "wui-drawer--bottom" : undefined,
                (x.c.getSide?.() as unknown) === "start" ? "wui-drawer--start" : undefined,
                (x.c.getSide?.() as unknown) === "end" ? "wui-drawer--end" : undefined,
                (x.c.getSide?.() as unknown) === "center" ? "wui-drawer--center" : undefined,
                (x.c.getSide?.() as unknown) === "anchor" ? "wui-drawer--anchor" : undefined,
                (
                  { xs: "wui-drawer--xs", sm: "wui-drawer--sm", lg: "wui-drawer--lg" } as Record<
                    string,
                    string
                  >
                )[String(x.p("size") ?? "md")],
              ],
              {
                d: { tabindex: "-1" },
                s: {
                  transition: (x.c.getState?.().dragOffset as unknown) === 0 ? undefined : "none",
                  "--wui-drawer-snap": (x.c.getShares?.() as unknown as Dyn)?.now,
                  "--wui-drawer-low": (x.c.getShares?.() as unknown as Dyn)?.lowest,
                },
              },
            );
          },
          (pl: Place) => {
            if (x.p("title") !== undefined || ls(x, "back")) {
              el(
                x,
                pl,
                "6",
                {
                  m: ["div", "bar"],
                  q: [
                    ["button", "back"],
                    ["h2", "title"],
                  ],
                },
                (node: Element) => {
                  w(x, node, x.c.getBarProps?.(), ["wui-drawer__bar"]);
                },
                (pl: Place) => {
                  if (ls(x, "back")) {
                    el(
                      x,
                      pl,
                      "8",
                      { m: ["button", "back"] },
                      (node: Element) => {
                        w(
                          x,
                          node,
                          x.c.getBackProps?.((d?: unknown) => x.emit("back", d)),
                          ["wui-drawer__back"],
                          { a: { "aria-label": drawerStrings.back } },
                        );
                      },
                      (pl: Place) => {
                        advance(
                          pl,
                          make(x, pl, "9", () => chevronLeftIcon(x.s.h.ownerDocument)),
                        );
                      },
                    );
                  } else {
                    hide(x, [["button", "back"]]);
                  }
                  if (x.p("title") !== undefined) {
                    el(
                      x,
                      pl,
                      "11",
                      { m: ["h2", "title"] },
                      (node: Element) => {
                        w(
                          x,
                          node,
                          x.c.getTitleProps?.(),
                          [
                            "wui-drawer__title",
                            x.p("titleLines") !== undefined
                              ? "wui-drawer__title--lines"
                              : undefined,
                          ],
                          { s: { "--wui-lines": x.p("titleLines") } },
                        );
                      },
                      (pl: Place) => {
                        text(x, pl, "12", x.p("title"));
                      },
                    );
                  } else {
                    hide(x, [["h2", "title"]]);
                  }
                },
              );
            } else {
              hide(x, [
                ["div", "bar"],
                ["button", "back"],
                ["h2", "title"],
              ]);
            }
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: {
        title: [2, undefined, ["h2", "title"]],
        titleLines: [4],
        discard: [1, false],
        step: [2],
        size: [2, "md"],
        to: [2, "body"],
        inline: [1, false],
      },
      rf: [["content", 0]],
      b: [
        [
          layer,
          {
            an: (x: X) => (x.c.isAnchored?.() ? x.c.getAnchor?.(x.ref("trigger")) : undefined),
            si: "bottom",
            sf: (x: X) => x.c.getAnchorSide?.(),
            al: "end",
            af: (x: X) => x.c.getAnchorAlign?.(),
            of: 8,
            mo: (x: X) => x.c.isModal?.(),
            ls: (x: X) => x.c.isModal?.(),
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.dismiss?.(...a),
            ak: "escape-key-down",
            bd: "overlay",
            bp: (x: X) => x.c.getOverlayProps?.(),
            bc: "wui-drawer-overlay",
            f: {},
          },
        ],
        [focus, { t: (x: X) => x.c.isModal?.() }],
        [outsidePress, { i: (x: X) => [x.ref("trigger")], k: "interact-outside" }],
        [
          effects,
          [
            { w: (x: X) => x.s.p(x.s.r, "wide") !== undefined, run: (x: X) => x.c.watchWide?.() },
            { w: (x: X) => x.c.isOpen?.(), run: (x: X) => x.c.holdSteps?.(x.n.o) },
            { f: (x: X) => x.p("step"), run: (x: X) => x.c.showStep?.(x.n.o, x.p("step")) },
            { r: (x: X) => x.c.isOpen?.(), run: (x: X) => x.so("opened", true) },
            {
              w: (x: X) =>
                x.p("discard") &&
                (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()) &&
                !x.c.isOpen?.(),
              run: (x: X) => afterExit(x.n.o as never, (() => x.so("opened", false)) as never),
            },
            {
              w: (x: X) => x.c.isOpen?.() && (x.c.getSide?.() as unknown) === "bottom",
              run: (x: X) => x.c.holdSheet?.(x.n.o),
            },
          ],
        ],
        [checks, { c: { overlay: ["Drawer"] } }],
      ],
      when: (x: X) =>
        x.c.isOpen?.() || (x.n.v.has("opened") ? x.n.v.get("opened") : x.c.isOpen?.()),
      sl: { default: [["dialog", "content", 1]] },
      pe: [
        ["div", "bar"],
        ["button", "back"],
        ["h2", "title"],
      ],
    },
    handle: {
      n: "DrawerHandle",
      r: (x: X, pl: Place) => {
        el(x, pl, "14", { m: ["button", "handle", 1] }, (node: Element) => {
          w(x, node, x.c.getHandleProps?.(), ["wui-drawer__handle"], {
            a: { "aria-label": x.c.canExpand?.() ? drawerStrings.expand : drawerStrings.collapse },
          });
        });
      },
      b: [[checks, { c: { name: "DrawerHandle", visible: "DrawerHandle" } }]],
    },
    body: {
      n: "DrawerBody",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "15",
          { m: ["div", "body", 1] },
          (node: Element) => {
            w(x, node, x.c.getBodyProps?.(), ["wui-drawer__body"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "body", 1]] },
    },
    header: {
      n: "DrawerHeader",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "17",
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
          "19",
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
          "21",
          { m: ["button", "close", 1] },
          (node: Element) => {
            w(x, node, x.c.getCloseProps?.({ label: slotted(x, "default") ? null : undefined }), [
              "wui-drawer__close",
            ]);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "23", () => closeIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
      },
      b: [[checks, { c: { name: "DrawerClose", visible: "DrawerClose" } }]],
      sl: { default: [["button", "close", 1]] },
    },
  },
  k: ["back", "bar", "body", "close", "content", "footer", "handle", "header", "title", "trigger"],
  models: {
    snap: [6, "snap-change", (x: X) => x.c.getSnap?.()],
    open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"],
  },
  ctl: (x: X) =>
    createDrawerController({
      side: () => x.p("side"),
      wide: () => x.p("wide"),
      anchor: () => x.p("anchor"),
      anchorSide: () => x.p("anchorSide"),
      anchorAlign: () => x.p("anchorAlign"),
      backOnDismiss: () => x.p("backOnDismiss"),
      dirty: () => x.p("dirty"),
      onDismissBlocked: (d?: unknown) => x.emit("dismissBlocked", d),
      wideFrom: () => x.p("wideFrom"),
      snapPoints: () => x.p("snapPoints"),
      snap: () => ov(x.s, "snap"),
      onSnapChange: (v: unknown) => ch(x.s, undefined, "snap", v),
      dragFrom: () => x.p("dragFrom"),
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
  h: hear,
};

/**
 * `<wui-drawer>`: Drawer, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiDrawerElement extends WuiElement<WuiDrawerEventMap> {
  static override readonly family: Family = family;

  declare side: DrawerSide;

  /**
   * Where it stands instead while the window is wide: `"end"`, a sheet along the side, or
   * `"center"`, a dialog. It is the same drawer: what it holds, its focus and where it is
   * scrolled to stay as the window is made wider or narrower.
   */
  declare wide: DrawerPlace | undefined;

  /** What it stands by with `wide="anchor"`, whatever opened it. */
  declare anchor: DrawerAnchor | null | undefined;

  /** The side of it a drawer that stands by something is on. */
  declare anchorSide: "top" | "bottom" | "start" | "end";

  /** Where it lines up along that side. */
  declare anchorAlign: "start" | "center" | "end";

  /**
   * Whether Escape, and the phone's own way back, take a drawer that has a way back (`onBack`)
   * one step back rather than close it.
   */
  declare backOnDismiss: boolean;

  /**
   * Whether something in it would be lost, what was typed: a press outside, a swipe, its handle,
   * Escape and the phone's way back then leave it open and tell `onDismissBlocked`. Its close
   * button and its owner close it as ever.
   */
  declare dirty: boolean | (() => boolean);

  /** From which width of the window on it is wide. */
  declare wideFrom: RoomSize | undefined;

  /**
   * The heights a bottom drawer stops at, each a share of the page's (`0.65`), or `"full"`: up to
   * a strip at the top of the page. It opens at the first.
   */
  declare snapPoints: readonly DrawerSnap[] | undefined;

  /**
   * What a finger pulls it by: `"handle"`, a bottom drawer's handle and the bar of its title
   * alone; `"anywhere"`, whatever in it does not scroll that way as well.
   */
  declare dragFrom: DrawerDragFrom;

  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it.
   */
  declare modal: boolean;

  /**
   * The snap now: setting it changes it without an event. Its attribute `snap` is where it
   * starts.
   */
  declare snap: DrawerSnap;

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
