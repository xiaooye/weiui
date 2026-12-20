// Generated from packages/core/src/blueprint/components/ai/message.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 67ecd73816e9150b
import { createMessageController, type MessageRole, type MessageStatus } from "@weiui/core/ai";
import { defineStreamingText } from "../ai/streaming-text.js";
import { announce, announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { ctx } from "../runtime/context.js";
import { effects } from "../runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { concat } from "../runtime/expr.js";
import { it } from "../runtime/item.js";
import { binding } from "../runtime/models.js";
import { nest } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, slot, slotted, text, unslot } from "../runtime/render.js";
import { syncs } from "../runtime/syncs.js";

/** The events `<wui-message>` and its parts dispatch. */
export interface WuiMessageEventMap extends HTMLElementEventMap {}

/** Message's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "message",
  root: {
    n: "Message",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["article", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [], { d: { role: "article" } });
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      role: [2],
      status: [2, "complete"],
      authorName: [2],
      error: [16],
      index: [4],
      announce: [2],
    },
    b: [
      [syncs, [["syncStatus", (x: X) => x.p("status")]]],
      [effects, [{ w: () => true, run: (x: X) => x.c.placed?.() }]],
    ],
    sl: { default: [["article", "root", 1]] },
  },
  parts: {
    author: {
      n: "MessageAuthor",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "3",
          { m: ["div", "author", 1] },
          (node: Element) => {
            w(x, node, x.c.getAuthorProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "5", x.c.getAuthorName?.());
            });
          },
        );
      },
      sl: { default: [["div", "author", 1]] },
    },
    avatar: {
      n: "MessageAvatar",
      r: (x: X, pl: Place) => {
        if (x.p("src") !== undefined) {
          el(x, pl, "7", { m: ["img", "avatar", 1] }, (node: Element) => {
            w(x, node, x.c.getAvatarProps?.(true), [], { a: { src: x.p("src") } });
          });
          hide(x, [["div", "avatar", 1]]);
          unslot(x, ["default"]);
        } else {
          el(
            x,
            pl,
            "8",
            { m: ["div", "avatar", 1] },
            (node: Element) => {
              w(x, node, x.c.getAvatarProps?.(false), []);
            },
            (pl: Place) => {
              slot(x, pl, "default", undefined, 1);
            },
          );
          hide(x, [["img", "avatar", 1]]);
        }
      },
      p: { src: [2] },
      sl: { default: [["div", "avatar", 1]] },
    },
    status: {
      n: "MessageStatus",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["div", "status", 1] },
          (node: Element) => {
            w(x, node, x.c.getStatusProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "12", x.c.getStatusText?.());
            });
          },
        );
      },
      when: (x: X) => slotted(x, "default") || x.c.getStatusText?.() !== undefined,
      sl: { default: [["div", "status", 1]] },
    },
    actions: {
      n: "MessageActions",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "13",
          { m: ["div", "actions", 1] },
          (node: Element) => {
            w(x, node, x.c.getActionsProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "actions", 1]] },
    },
    time: {
      n: "MessageTime",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "15",
          { m: ["time", "time", 1] },
          (node: Element) => {
            w(x, node, x.c.getTimeProps?.(x.p("dateTime")), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      p: { dateTime: [2] },
      sl: { default: [["time", "time", 1]] },
    },
    body: {
      n: "MessageBody",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "17",
          { m: ["div", "body", 1] },
          (node: Element) => {
            w(x, node, x.c.getBodyProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default");
            if (x.p("parts") !== undefined) {
              const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                for (const [i1, v] of list(of).entries()) {
                  const x1 = x.at(
                    new Map<string, unknown>([...(x.i ?? []), ["entry", v], ["at", i1]]),
                  );
                  const k1 = JSON.stringify(
                    concat((it(x1, "entry") as unknown as Dyn)?.type, ":", it(x1, "at")),
                  );
                  if (((it(x1, "entry") as unknown as Dyn)?.type as unknown) === "text") {
                    nest(x1, pl, `${k}.${k1}.23`, "wui-streaming-text", {
                      text: (it(x1, "entry") as unknown as Dyn)?.text,
                      streaming:
                        ((it(x1, "entry") as unknown as Dyn)?.state as unknown) === "streaming",
                      citations: (it(x1, "entry") as unknown as Dyn)?.citations,
                      markdown: !((x1.s.p(x1.s.r, "role") as unknown) === "user"),
                    });
                  } else {
                  }
                }
              };
              each1(x, pl, "20", x.p("parts"));
            } else {
            }
          },
        );
      },
      p: { parts: [24] },
      sl: { default: [["div", "body", 1]], part: [["div", "body", 1]] },
    },
  },
  k: ["actions", "author", "avatar", "body", "root", "status", "time"],
  al: { role: "messageRole" },
  ctl: (x: X) =>
    createMessageController({
      id: x.s.id(),
      role: () => x.p("role"),
      status: () => x.p("status"),
      authorName: () => x.p("authorName"),
      error: () => x.p("error"),
      announce: () => x.p("announce") ?? announce(x),
      list: () => ctx(x, "wui-message-list"),
      index: () => x.p("index"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-message>`: Message, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiMessageElement extends WuiElement<WuiMessageEventMap> {
  static override readonly family: Family = family;

  declare messageRole: MessageRole;

  declare status: MessageStatus;

  /** The author's name; `message.author.<role>` when absent. */
  declare authorName: string | undefined;

  /** What went wrong, for the `error` status. */
  declare error: { message: string } | undefined;

  /** Its place among the list's loaded messages, from 0. */
  declare index: number | undefined;

  /** How its status is spoken; the provider's when absent. */
  declare announce: "status" | "sentences" | "complete" | undefined;
}

/** Registers `<wui-message>`; safe to call more than once. */
export function defineMessage(): void {
  define("wui-message", WuiMessageElement);
  defineStreamingText();
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-message": WuiMessageElement;
  }
}
