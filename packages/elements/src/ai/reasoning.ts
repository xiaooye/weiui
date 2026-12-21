// Generated from packages/core/src/blueprint/components/ai/reasoning.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 14cc0097e93eb57b
import { createReasoningController } from "@weiui/core/ai";
import { active } from "../runtime/active.js";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { binding, ch, ov } from "../runtime/models.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, lit, slot, text } from "../runtime/render.js";

/** The events `<wui-reasoning>` and its parts dispatch. */
export interface WuiReasoningEventMap extends HTMLElementEventMap {
  /** The open a user asked for. Cancelable: preventing it keeps the open as it was. */
  "open-change": CustomEvent<boolean>;
}

/** Reasoning's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "reasoning",
  root: {
    n: "Reasoning",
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
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      streaming: [1, false],
      startedAt: [4],
      duration: [4],
      redacted: [1, false],
      defaultOpen: [1, false, undefined, "open"],
    },
    b: [[active, { w: (x: X) => x.p("streaming"), a: "start", z: "stop" }]],
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    trigger: {
      n: "ReasoningTrigger",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["button", "trigger", 1] },
          (node: Element) => {
            w(x, node, x.c.getTriggerProps?.(), []);
          },
          (pl: Place) => {
            text(x, pl, "4", x.c.getLabel?.());
            if (!((x.c.getElapsedText?.() as unknown) === "")) {
              lit(x, pl, "6", " ");
              el(
                x,
                pl,
                "7",
                { m: ["span", "elapsed"] },
                (node: Element) => {
                  w(x, node, x.c.getElapsedProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "8", x.c.getElapsedText?.());
                },
              );
            } else {
              hide(x, [["span", "elapsed"]]);
            }
          },
        );
      },
      b: [[checks, { c: { name: "ReasoningTrigger", visible: "ReasoningTrigger" } }]],
    },
    content: {
      n: "ReasoningContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "9",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
            if (
              !((x.c.getRedactedProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
            ) {
              el(
                x,
                pl,
                "12",
                { m: ["p", "redacted"] },
                (node: Element) => {
                  w(x, node, x.c.getRedactedProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "13", x.c.getRedactedText?.());
                },
              );
            } else {
              hide(x, [["p", "redacted"]]);
            }
          },
        );
      },
      when: (x: X) => x.c.isOpen?.(),
      sl: { default: [["div", "content", 1]] },
      pe: [["p", "redacted"]],
    },
  },
  k: ["content", "elapsed", "redacted", "root", "trigger"],
  models: { open: [1, "open-change", (x: X) => x.c.getState?.().open, "defaultOpen"] },
  ctl: (x: X) =>
    createReasoningController({
      id: x.s.id(),
      streaming: () => x.p("streaming"),
      startedAt: () => x.p("startedAt"),
      duration: () => x.p("duration"),
      redacted: () => x.p("redacted"),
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
};

/**
 * `<wui-reasoning>`: Reasoning, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiReasoningElement extends WuiElement<WuiReasoningEventMap> {
  static override readonly family: Family = family;

  /** Whether the model is still thinking. */
  declare streaming: boolean;

  /** When it started, in epoch milliseconds: the elapsed count starts there. */
  declare startedAt: number | undefined;

  /** How long it took, in milliseconds, once known (`ReasoningPart.durationMs`). */
  declare duration: number | undefined;

  /** Whether the provider withheld some of it. */
  declare redacted: boolean;

  /**
   * The open now: setting it changes it without an event. Its attribute `open` is where it starts
   * (the open at first, while it holds its own state).
   */
  declare open: boolean;
}

/** Registers `<wui-reasoning>`; safe to call more than once. */
export function defineReasoning(): void {
  define("wui-reasoning", WuiReasoningElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-reasoning": WuiReasoningElement;
  }
}
