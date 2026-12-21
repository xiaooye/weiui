// Generated from packages/core/src/blueprint/components/ai/message-list.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ce95b180fe83cdb6
import { createMessageListController } from "@weiui/core/ai";
import { announce, announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { effects } from "../runtime/effects.js";
import {
  attr,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { hear, ls } from "../runtime/listens.js";
import { binding } from "../runtime/models.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, slot, text } from "../runtime/render.js";

/** The events `<wui-message-list>` and its parts dispatch. */
export interface WuiMessageListEventMap extends HTMLElementEventMap {
  /**
   * MessageList's `loadHistory`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  loadHistory: CustomEvent<unknown>;
  /**
   * MessageList's `stuckChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  stuckChange: CustomEvent<unknown>;
  /**
   * MessageList's `requestVisible`, dispatched on its element; it bubbles. The detail is what
   * Core reports with it.
   */
  requestVisible: CustomEvent<unknown>;
  /**
   * MessageList's `leave`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  leave: CustomEvent<unknown>;
}

/** MessageList's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "message-list",
  root: {
    n: "MessageList",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), []);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "scroller"],
              q: [
                ["div", "content"],
                ["div", "historyStatus"],
              ],
              sl: ["default"],
              r: "scroller",
            },
            (node: Element) => {
              w(x, node, x.c.getScrollerProps?.(), [], {
                d: { "aria-describedby": attr(x, "aria-describedby") },
              });
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                {
                  m: ["div", "content"],
                  q: [["div", "historyStatus"]],
                  sl: ["default"],
                  r: "content",
                },
                (node: Element) => {
                  w(x, node, x.c.getContentProps?.(), []);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "4",
                    { m: ["div", "historyStatus"] },
                    (node: Element) => {
                      w(x, node, x.c.getHistoryStatusProps?.(), []);
                    },
                    (pl: Place) => {
                      text(x, pl, "5", x.c.getHistoryStatusText?.());
                    },
                  );
                  slot(x, pl, "default", undefined, 1);
                },
              );
            },
          );
          el(
            x,
            pl,
            "7",
            { m: ["button", "jumpToLatest"], sl: ["jumpToLatest"] },
            (node: Element) => {
              w(x, node, x.c.getJumpToLatestProps?.(), []);
            },
            (pl: Place) => {
              slot(x, pl, "jumpToLatest", (pl: Place) => {
                text(x, pl, "9", x.c.getJumpToLatestLabel?.());
              });
            },
          );
        },
      );
    },
    p: {
      id: [2],
      count: [4],
      total: [4],
      moreHistory: [1, false],
      loadingHistory: [1, false],
      historyThreshold: [4, 400],
      stickThreshold: [4, 48],
      label: [2],
      labelledBy: [2],
      announce: [2],
    },
    rf: [
      ["scroller", ["div", "scroller"]],
      ["content", ["div", "content"]],
    ],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.ref("scroller"), x.ref("content")) },
          { f: (x: X) => [x.p("count"), x.p("loadingHistory")], run: (x: X) => x.c.sync?.() },
        ],
      ],
    ],
    sl: {
      default: [
        ["div", "content"],
        ["div", "scroller"],
        ["div", "root", 1],
      ],
      jumpToLatest: [
        ["button", "jumpToLatest"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "scroller"],
      ["div", "content"],
      ["div", "historyStatus"],
      ["button", "jumpToLatest"],
    ],
  },
  k: ["content", "historyStatus", "jumpToLatest", "root", "scroller"],
  ctl: (x: X) =>
    createMessageListController({
      id: x.s.id(),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      labelledBy: () => x.p("labelledBy") ?? attr(x, "aria-labelledby"),
      count: () => x.p("count"),
      total: () => x.p("total"),
      moreHistory: () => x.p("moreHistory"),
      loadingHistory: () => x.p("loadingHistory"),
      historyThreshold: x.p("historyThreshold"),
      stickThreshold: x.p("stickThreshold"),
      announce: () => x.p("announce") ?? announce(x),
      onLoadHistory: (d?: unknown) => x.emit("loadHistory", d),
      onStuckChange: (d?: unknown) => x.emit("stuckChange", d),
      onRequestVisible: (d?: unknown) => x.emit("requestVisible", d),
      get onLeave() {
        return ls(x, "leave") ? (d?: unknown) => x.emit("leave", d) : undefined;
      },
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x, 1),
      reducedMotion: () => reducedMotion(),
    } as never),
  cb: binding,
  h: hear,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-message-list>`: MessageList, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiMessageListElement extends WuiElement<WuiMessageListEventMap> {
  static override readonly family: Family = family;

  /** How many messages are loaded. */
  declare count: number;

  /** How many messages the whole conversation has, when known. */
  declare total: number | undefined;

  /** Whether earlier messages can still be loaded. */
  declare moreHistory: boolean;

  /** Whether earlier messages are being loaded now. */
  declare loadingHistory: boolean;

  /** How close to the start, in pixels, asks for history. */
  declare historyThreshold: number;

  /** How close to the end, in pixels, still counts as at the end. */
  declare stickThreshold: number;

  /**
   * The list's name. Without it, the `aria-label` written on the list; else "Conversation".
   * Ignored with `labelledBy`.
   */
  declare label: string | undefined;

  /**
   * The IDs of the elements that name the list, over `label`. Without it, the `aria-labelledby`
   * written on the list.
   */
  declare labelledBy: string | undefined;

  /**
   * How much of a response is spoken; the provider's when absent (the provider it renders is
   * given it).
   */
  declare announce: "status" | "sentences" | "complete" | undefined;
}

/** Registers `<wui-message-list>`; safe to call more than once. */
export function defineMessageList(): void {
  define("wui-message-list", WuiMessageListElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-message-list": WuiMessageListElement;
  }
}
