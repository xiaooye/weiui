// Generated from packages/core/src/blueprint/components/ai/message-feedback.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 0985367abe35d73a
import type { CollectionItem } from "@weiui/core";
import { createMessageFeedbackController, type FeedbackValue } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { it } from "../runtime/item.js";
import { binding, ch, ov } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, lit, slot, text } from "../runtime/render.js";

/** The events `<wui-message-feedback>` and its parts dispatch. */
export interface WuiMessageFeedbackEventMap extends Omit<HTMLElementEventMap, "submit"> {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<FeedbackValue>;
  /**
   * MessageFeedback's `submit`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  submit: CustomEvent<unknown>;
}

/** MessageFeedback's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "message-feedback",
  root: {
    n: "MessageFeedback",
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
            { m: ["button", "up"], sl: ["upIcon"] },
            (node: Element) => {
              w(x, node, x.c.getUpProps?.(), []);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["span"], sl: ["upIcon"] },
                (node: Element) => {
                  w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                },
                (pl: Place) => {
                  slot(x, pl, "upIcon", (pl: Place) => {
                    lit(x, pl, "5", "👍", 1);
                  });
                },
              );
            },
          );
          el(
            x,
            pl,
            "6",
            { m: ["button", "down"], sl: ["downIcon"] },
            (node: Element) => {
              w(x, node, x.c.getDownProps?.(), []);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "7",
                { m: ["span"], sl: ["downIcon"] },
                (node: Element) => {
                  w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                },
                (pl: Place) => {
                  slot(x, pl, "downIcon", (pl: Place) => {
                    lit(x, pl, "9", "👎", 1);
                  });
                },
              );
            },
          );
          slot(x, pl, "default", (pl: Place) => {
            part(x, pl, "11", "div", "form", {});
          });
          if (!((x.c.getThanksProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden) {
            el(
              x,
              pl,
              "13",
              { m: ["p", "thanks"] },
              (node: Element) => {
                w(x, node, x.c.getThanksProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "14", (x.c.getTexts?.() as unknown as Dyn)?.thanks);
              },
            );
          } else {
            hide(x, [["p", "thanks"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      defaultValue: [2, undefined, undefined, "value"],
      reasons: [24],
      askReasonFor: [2, "down"],
      comment: [1, true],
    },
    sl: {
      upIcon: [
        ["button", "up"],
        ["div", "root", 1],
      ],
      downIcon: [
        ["button", "down"],
        ["div", "root", 1],
      ],
      default: [["div", "root", 1]],
    },
    pe: [
      ["button", "up"],
      ["button", "down"],
      ["p", "thanks"],
    ],
  },
  parts: {
    form: {
      n: "MessageFeedbackReasons",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "15",
          { m: ["div", "form", 1] },
          (node: Element) => {
            w(x, node, x.c.getFormProps?.(), []);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "16",
              { m: ["p", "reasonLabel"] },
              (node: Element) => {
                w(x, node, x.c.getReasonLabelProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "17", (x.c.getTexts?.() as unknown as Dyn)?.reasonLabel);
              },
            );
            if ((x.c.getReasons?.() as unknown as Dyn)?.length) {
              el(
                x,
                pl,
                "19",
                { m: ["div", "reasons"], q: [["button", "reason"]] },
                (node: Element) => {
                  w(x, node, x.c.getReasonsProps?.(), []);
                },
                (pl: Place) => {
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["reason", v]]));
                      const k1 = JSON.stringify((it(x1, "reason") as unknown as Dyn)?.value);
                      el(
                        x1,
                        pl,
                        `${k}.${k1}.21`,
                        { m: ["button", "reason"] },
                        (node: Element) => {
                          w(
                            x1,
                            node,
                            x1.c.getReasonProps?.((it(x1, "reason") as unknown as Dyn)?.value),
                            [],
                          );
                        },
                        (pl: Place) => {
                          text(
                            x1,
                            pl,
                            `${k}.${k1}.22`,
                            (it(x1, "reason") as unknown as Dyn)?.label,
                          );
                        },
                      );
                    }
                  };
                  each1(x, pl, "20", x.c.getReasons?.());
                },
              );
            } else {
              hide(x, [
                ["div", "reasons"],
                ["button", "reason"],
              ]);
            }
            if (
              !((x.c.getCommentProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
            ) {
              el(x, pl, "24", { m: ["textarea", "comment"] }, (node: Element) => {
                w(x, node, x.c.getCommentProps?.(), []);
              });
            } else {
              hide(x, [["textarea", "comment"]]);
            }
            el(
              x,
              pl,
              "25",
              { m: ["button", "submit"] },
              (node: Element) => {
                w(x, node, x.c.getSubmitProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "26", (x.c.getTexts?.() as unknown as Dyn)?.submit);
              },
            );
          },
        );
      },
      when: (x: X) =>
        !((x.c.getFormProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden,
    },
  },
  k: [
    "comment",
    "down",
    "form",
    "reason",
    "reasonLabel",
    "reasons",
    "root",
    "submit",
    "thanks",
    "up",
  ],
  models: { value: [2, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"] },
  ctl: (x: X) =>
    createMessageFeedbackController({
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      reasons: () => x.p("reasons"),
      askReasonFor: () => x.p("askReasonFor"),
      comment: () => x.p("comment"),
      onSubmit: (d?: unknown) => x.emit("submit", d),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-message-feedback>`: MessageFeedback, upgraded in place from the HTML a consumer writes
 * (see the README's reference).
 */
export class WuiMessageFeedbackElement extends WuiElement<WuiMessageFeedbackEventMap> {
  static override readonly family: Family = family;

  /** Ready-made reasons to choose from. */
  declare reasons: readonly CollectionItem[] | undefined;

  /** Which value asks for a reason. */
  declare askReasonFor: "down" | "both" | "none";

  /** Whether the form has a comment field. */
  declare comment: boolean;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: FeedbackValue;
}

/** Registers `<wui-message-feedback>`; safe to call more than once. */
export function defineMessageFeedback(): void {
  define("wui-message-feedback", WuiMessageFeedbackElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-message-feedback": WuiMessageFeedbackElement;
  }
}
