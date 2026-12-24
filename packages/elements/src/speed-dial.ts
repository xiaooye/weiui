// Generated from packages/core/src/blueprint/components/speed-dial.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 1788fe594abd3545
import {
  type SpeedDialDirection,
  type SpeedDialTriggerMode,
  speedDialMenuSide,
  speedDialStrings,
} from "@weiui/core";
import { createSpeedDialController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { number } from "./runtime/collect.js";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import {
  define,
  type Family,
  type Place,
  type State,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { part } from "./runtime/nest.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, lit, slot } from "./runtime/render.js";

/** The events `<wui-speed-dial>` and its parts dispatch. */
export interface WuiSpeedDialEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * SpeedDial asks before a press outside closes it, dispatched on its element with the DOM event
   * as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** SpeedDial's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "speed-dial",
  root: {
    n: "SpeedDial",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-speed-dial",
            x.p("direction") === undefined || x.p("direction") === null
              ? undefined
              : `wui-speed-dial--${x.p("direction")}`,
          ]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["button", "trigger"], sl: ["icon"], r: "trigger" },
            (node: Element) => {
              w(x, node, x.c.getTriggerProps?.(), ["wui-speed-dial__trigger"]);
            },
            (pl: Place) => {
              slot(x, pl, "icon", (pl: Place) => {
                lit(x, pl, "4", "+", 1);
              });
            },
          );
          part(x, pl, "5", "div", "menu", {}, (pl: Place) => {
            slot(x, pl, "default");
          });
        },
      );
    },
    p: {
      id: [2],
      defaultOpen: [1, false, undefined, "open"],
      label: [2],
      direction: [2, "up"],
      trigger: [2, "click"],
      closeDelay: [4, 200],
    },
    rf: [
      ["root", 0],
      ["trigger", ["button", "trigger"]],
    ],
    b: [
      [outsidePress, { i: () => [], k: "interact-outside" }],
      [dispose, "cancelPending"],
    ],
    sl: {
      icon: [
        ["button", "trigger"],
        ["div", "root", 1],
      ],
      default: [["div", "root", 1]],
    },
    pe: [["button", "trigger"]],
  },
  parts: {
    menu: {
      n: "SpeedDialMenu",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "7",
          { m: ["div", "menu", 1] },
          (node: Element) => {
            w(x, node, x.c.getMenuProps?.(), ["wui-speed-dial__menu"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      rf: [["menu", 0]],
      b: [
        [
          layer,
          {
            an: (x: X) => x.ref("trigger"),
            sf: (x: X) => speedDialMenuSide(x.s.p(x.s.r, "direction") as never),
            al: "center",
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
          },
        ],
        [effects, [{ w: (x: X) => x.c.isOpen?.(), run: (x: X) => x.c.menuShown?.(x.n.o) }]],
        [checks, { c: { overlay: ["SpeedDial"] } }],
      ],
      when: (x: X) => x.c.isOpen?.(),
      sl: { default: [["div", "menu", 1]] },
    },
    action: {
      n: "SpeedDialAction",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "9",
          { m: ["span"], ho: 1 },
          (node: Element) => {
            w(x, node, undefined, ["wui-speed-dial__action-wrap"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "10",
              { m: ["button", "action", 1] },
              (node: Element) => {
                w(x, node, x.c.getActionProps?.(x.n.i, x.p("label")), ["wui-speed-dial__action"], {
                  d: { title: x.p("label") },
                });
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          },
        );
      },
      p: { label: [2] },
      b: [[checks, { c: { name: "SpeedDialAction", visible: "SpeedDialAction" } }]],
      sl: { default: [["button", "action", 1]] },
    },
  },
  k: ["action", "menu", "root", "trigger"],
  models: { open: [1, "open-change", (x: X) => x.c.isOpen?.(), "defaultOpen"] },
  ctl: (x: X) =>
    createSpeedDialController({
      id: x.s.id(),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      label: () => x.p("label"),
      direction: () => x.p("direction"),
      trigger: () => x.p("trigger"),
      closeDelay: () => x.p("closeDelay"),
      locale: () => locale(x.s.h),
      strings: () => speedDialStrings,
    } as never),
  pre: (s: State) => {
    number(s, "SpeedDialMenu", ["SpeedDialAction"]);
  },
  pd: discover,
  cb: binding,
};

/**
 * `<wui-speed-dial>`: SpeedDial, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiSpeedDialElement extends WuiElement<WuiSpeedDialEventMap> {
  static override readonly family: Family = family;

  /** The accessible name of the dial and of its menu of actions. */
  declare label: string | undefined;

  declare direction: SpeedDialDirection;

  declare trigger: SpeedDialTriggerMode;

  /**
   * Milliseconds the dial stays open after the pointer leaves it, when it opens on hover: a grace
   * period for a pointer that strays and comes back.
   */
  declare closeDelay: number;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-speed-dial>`; safe to call more than once. */
export function defineSpeedDial(): void {
  define("wui-speed-dial", WuiSpeedDialElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-speed-dial": WuiSpeedDialElement;
  }
}
