// Generated from packages/core/src/blueprint/components/ai/response-error.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f13aa2270c3a28d6
import { focusClosestOnRemoval } from "@weiui/core";
import { createResponseErrorController } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import { effects } from "../runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "../runtime/element.js";
import { hear, ls } from "../runtime/listens.js";
import { binding, ch, ov } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, slot, text, unslot } from "../runtime/render.js";
import { syncs } from "../runtime/syncs.js";

/** The events `<wui-response-error>` and its parts dispatch. */
export interface WuiResponseErrorEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
  /**
   * ResponseError's `retry`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  retry: CustomEvent<unknown>;
}

/** ResponseError's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "response-error",
  root: {
    n: "ResponseError",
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
            { t: (x: X) => `h${x.p("headingLevel") ?? ""}`, m: ["h{headingLevel}", "title"] },
            (node: Element) => {
              w(x, node, x.c.getTitleProps?.(), []);
            },
            (pl: Place) => {
              text(x, pl, "3", x.c.getTitle?.());
            },
          );
          if (x.p("message") !== undefined) {
            el(
              x,
              pl,
              "5",
              { m: ["p", "message"] },
              (node: Element) => {
                w(x, node, x.c.getMessageProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "6", x.p("message"));
              },
            );
          } else {
            hide(x, [["p", "message"]]);
          }
          slot(x, pl, "default", (pl: Place) => {
            if (x.p("details") !== undefined) {
              part(x, pl, "9", "button", "detailsTrigger", {}, (pl: Place) => {
                text(x, pl, "10", x.p("details"));
              });
            } else {
            }
            part(x, pl, "11", "button", "retry", {});
          });
        },
      );
    },
    p: {
      id: [2],
      title: [2],
      message: [2, undefined, ["p", "message"]],
      details: [2],
      retryable: [1, true],
      retrying: [1, false],
      announce: [1, false],
      defaultOpen: [1, false, undefined, "open"],
      headingLevel: [4, 3],
    },
    b: [
      [syncs, [["syncRetrying", (x: X) => x.p("retrying")]]],
      [effects, [{ run: (x: X) => x.c.appear?.() }]],
    ],
    sl: { default: [["div", "root", 1]] },
    pe: [
      ["h{headingLevel}", "title"],
      ["p", "message"],
    ],
  },
  parts: {
    retry: {
      n: "ResponseErrorRetry",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "12",
          { m: ["button", "retry", 1] },
          (node: Element) => {
            w(x, node, x.c.getRetryProps?.(), []);
          },
          (pl: Place) => {
            text(x, pl, "13", x.c.getRetryLabel?.());
          },
        );
      },
      rf: [["retry", 0]],
      b: [
        [
          effects,
          [
            {
              w: (x: X) => x.c.canRetry?.(),
              run: (x: X) => focusClosestOnRemoval(x.n.o as never, "article" as never),
            },
          ],
        ],
        [checks, { c: { name: "ResponseErrorRetry", visible: "ResponseErrorRetry" } }],
      ],
      when: (x: X) => x.c.canRetry?.(),
    },
    detailsTrigger: {
      n: "ResponseErrorDetails",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "14",
          { m: ["button", "detailsTrigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getDetailsTriggerProps?.(), []);
          },
          (pl: Place) => {
            text(x, pl, "15", x.c.getDetailsLabel?.());
          },
        );
        if (x.c.isOpen?.()) {
          el(
            x,
            pl,
            "17",
            { m: ["pre", "details"], sl: ["default"], r: "details" },
            (node: Element) => {
              w(x, node, x.c.getDetailsProps?.(), []);
            },
            (pl: Place) => {
              slot(x, pl, "default", undefined, 1);
            },
          );
        } else {
          hide(x, [["pre", "details"]]);
          unslot(x, ["default"]);
        }
      },
      fr: 1,
      fw: ["pre", "details"],
      rf: [["details", ["pre", "details"]]],
      sl: { default: [["pre", "details"]] },
      pe: [["pre", "details"]],
    },
  },
  k: ["details", "detailsTrigger", "message", "retry", "root", "title"],
  al: { title: "responseErrorTitle" },
  models: { open: [1, "open-change", (x: X) => x.c.getState?.().open, "defaultOpen"] },
  ctl: (x: X) =>
    createResponseErrorController({
      id: x.s.id(),
      title: () => x.p("title"),
      message: () => x.p("message"),
      details: () => x.p("details"),
      retryable: () => x.p("retryable"),
      retrying: () => x.p("retrying"),
      get onRetry() {
        return ls(x, "retry") ? (d?: unknown) => x.emit("retry", d) : undefined;
      },
      announce: () => x.p("announce"),
      open: () => ov(x.s, "open"),
      defaultOpen: x.p("defaultOpen"),
      onOpenChange: (v: unknown) => ch(x.s, undefined, "open", v),
      closedContent: "unmounted",
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
  h: hear,
};

/**
 * `<wui-response-error>`: ResponseError, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiResponseErrorElement extends WuiElement<WuiResponseErrorEventMap> {
  static override readonly family: Family = family;

  declare responseErrorTitle: string | undefined;

  declare message: string | undefined;

  /** Technical details, shown as text behind a disclosure. */
  declare details: string | undefined;

  /** Whether Retry is offered. */
  declare retryable: boolean;

  /** Whether a retry is under way (the owner's). */
  declare retrying: boolean;

  /**
   * Whether it announces itself, assertively, when it appears. Off by default: the message's
   * error status has already been announced.
   */
  declare announce: boolean;

  /** The heading's level. */
  declare headingLevel: 2 | 3 | 4 | 5 | 6;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-response-error>`; safe to call more than once. */
export function defineResponseError(): void {
  define("wui-response-error", WuiResponseErrorElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-response-error": WuiResponseErrorElement;
  }
}
