// Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 0090c74683877437
import { createPromptAttachmentsController, type PromptAttachment } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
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
import { attachIcon, removeIcon, retryIcon } from "../runtime/glyphs.js";
import { it } from "../runtime/item.js";
import { hear, ls } from "../runtime/listens.js";
import { binding, ch, ov } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { advance, el, list, make, slot, text } from "../runtime/render.js";

/** The events `<wui-prompt-attachments>` and its parts dispatch. */
export interface WuiPromptAttachmentsEventMap extends HTMLElementEventMap {
  /**
   * The attachments a user asked for. Cancelable: preventing it keeps the attachments as it was.
   */
  "attachments-change": CustomEvent<readonly PromptAttachment[]>;
  /**
   * PromptAttachments's `filesAccepted`, dispatched on its element; it bubbles. The detail is
   * what Core reports with it.
   */
  filesAccepted: CustomEvent<unknown>;
  /**
   * PromptAttachments's `reject`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  reject: CustomEvent<unknown>;
  /**
   * PromptAttachments's `retry`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  retry: CustomEvent<unknown>;
}

/** PromptAttachments's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "prompt-attachments",
  root: {
    n: "PromptAttachments",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: {
      id: [2],
      accept: [2],
      maxSize: [4],
      maxFiles: [4],
      multiple: [1, true],
      disabled: [1, false],
      defaultAttachments: [24, undefined, undefined, "attachments"],
    },
    b: [
      [
        effects,
        [
          {
            f: (x: X) => x.p("attachments"),
            run: (x: X) =>
              x.p("attachments") !== undefined
                ? x.c.syncAttachments?.(x.p("attachments"))
                : undefined,
          },
        ],
      ],
    ],
    sl: { default: [] },
  },
  parts: {
    pick: {
      n: "PromptAttachmentsPick",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "2",
          { m: ["button", "pick", 1] },
          (node: Element) => {
            w(x, node, x.c.getPickProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "4", () => attachIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
        el(x, pl, "5", { m: ["input", "input"] }, (node: Element) => {
          w(x, node, x.c.getInputProps?.(), []);
        });
      },
      fr: 1,
      rf: [["pick", 0]],
      b: [[checks, { c: { name: "PromptAttachmentsPick", visible: "PromptAttachmentsPick" } }]],
      sl: { default: [["button", "pick", 1]] },
      pe: [["input", "input"]],
    },
    list: {
      n: "PromptAttachmentsList",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["ul", "list", 1] },
          (node: Element) => {
            w(x, node, x.c.getListProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                for (const v of list(of)) {
                  const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["attachment", v]]));
                  const k1 = JSON.stringify((it(x1, "attachment") as unknown as Dyn)?.id);
                  part(x1, pl, `${k}.${k1}.9`, "li", "item", { attachment: it(x1, "attachment") });
                }
              };
              each1(x, pl, "8", x.c.getAttachments?.());
            });
          },
        );
      },
      when: (x: X) => !(((x.c.getAttachments?.() as unknown as Dyn)?.length as unknown) === 0),
      sl: { default: [["ul", "list", 1]] },
    },
    item: {
      n: "PromptAttachment",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["li", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.((x.p("attachment") as unknown as Dyn)?.id), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              part(x, pl, "12", "span", "itemName", {});
              if (((x.p("attachment") as unknown as Dyn)?.status as unknown) === "uploading") {
                part(x, pl, "14", "div", "itemProgress", {});
              } else {
              }
              if (((x.p("attachment") as unknown as Dyn)?.status as unknown) === "error") {
                part(x, pl, "16", "div", "itemError", {});
                part(x, pl, "17", "button", "itemRetry", {});
              } else {
              }
              part(x, pl, "18", "button", "itemRemove", {});
            });
          },
        );
      },
      p: { attachment: [16] },
      pv: ["attachment"],
      sl: { default: [["li", "item", 1]] },
    },
    itemName: {
      n: "PromptAttachmentName",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "19",
          { m: ["span", "itemName", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemNameProps?.((it(x, "attachment") as unknown as Dyn)?.id), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "21", (it(x, "attachment") as unknown as Dyn)?.name);
            });
          },
        );
      },
      w: "PromptAttachment",
      sl: { default: [["span", "itemName", 1]] },
    },
    itemProgress: {
      n: "PromptAttachmentProgress",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "22",
          { m: ["div", "itemProgress", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProgressProps?.((it(x, "attachment") as unknown as Dyn)?.id), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      w: "PromptAttachment",
      sl: { default: [["div", "itemProgress", 1]] },
    },
    itemError: {
      n: "PromptAttachmentError",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "24",
          { m: ["div", "itemError", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemErrorProps?.((it(x, "attachment") as unknown as Dyn)?.id), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "26", x.c.getErrorText?.((it(x, "attachment") as unknown as Dyn)?.id));
            });
          },
        );
      },
      w: "PromptAttachment",
      sl: { default: [["div", "itemError", 1]] },
    },
    itemRetry: {
      n: "PromptAttachmentRetry",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "27",
          { m: ["button", "itemRetry", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemRetryProps?.((it(x, "attachment") as unknown as Dyn)?.id), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "29", () => retryIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
      },
      w: "PromptAttachment",
      b: [[checks, { c: { name: "PromptAttachmentRetry", visible: "PromptAttachmentRetry" } }]],
      sl: { default: [["button", "itemRetry", 1]] },
    },
    itemRemove: {
      n: "PromptAttachmentRemove",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "30",
          { m: ["button", "itemRemove", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemRemoveProps?.((it(x, "attachment") as unknown as Dyn)?.id), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              advance(
                pl,
                make(x, pl, "32", () => removeIcon(x.s.h.ownerDocument)),
              );
            });
          },
        );
      },
      w: "PromptAttachment",
      b: [[checks, { c: { name: "PromptAttachmentRemove", visible: "PromptAttachmentRemove" } }]],
      sl: { default: [["button", "itemRemove", 1]] },
    },
    dropOverlay: {
      n: "PromptAttachmentsDropOverlay",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "33",
          { m: ["div", "dropOverlay", 1] },
          (node: Element) => {
            w(x, node, x.c.getDropOverlayProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "35", x.c.getDropText?.());
            });
          },
        );
      },
      sl: { default: [["div", "dropOverlay", 1]] },
    },
    rejections: {
      n: "PromptAttachmentsRejections",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "36",
          { m: ["div", "rejections", 1] },
          (node: Element) => {
            w(x, node, x.c.getRejectionsProps?.(), []);
          },
          (pl: Place) => {
            const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
              for (const v of list(of)) {
                const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["message", v]]));
                const k2 = JSON.stringify(it(x2, "message"));
                el(x2, pl, `${k}.${k2}.38`, { m: ["p"] }, undefined, (pl: Place) => {
                  text(x2, pl, `${k}.${k2}.39`, it(x2, "message"));
                });
              }
            };
            each2(x, pl, "37", x.c.getRejectionMessages?.());
          },
        );
      },
      when: (x: X) =>
        !(((x.c.getRejectionMessages?.() as unknown as Dyn)?.length as unknown) === 0),
    },
  },
  k: [
    "dropOverlay",
    "input",
    "item",
    "itemError",
    "itemName",
    "itemProgress",
    "itemRemove",
    "itemRetry",
    "list",
    "pick",
    "rejections",
  ],
  models: {
    attachments: [
      24,
      "attachments-change",
      (x: X) => x.c.getState?.().attachments,
      "defaultAttachments",
    ],
  },
  ctl: (x: X) =>
    createPromptAttachmentsController({
      id: x.s.id(),
      accept: () => x.p("accept"),
      maxSize: () => x.p("maxSize"),
      maxFiles: () => x.p("maxFiles"),
      multiple: () => x.p("multiple"),
      disabled: () => x.p("disabled"),
      attachments: () => ov(x.s, "attachments"),
      defaultAttachments: x.p("defaultAttachments"),
      onAttachmentsChange: (v: unknown) => ch(x.s, undefined, "attachments", v),
      get onFilesAccepted() {
        return ls(x, "filesAccepted") ? (d?: unknown) => x.emit("filesAccepted", d) : undefined;
      },
      get onReject() {
        return ls(x, "reject") ? (d?: unknown) => x.emit("reject", d) : undefined;
      },
      get onRetry() {
        return ls(x, "retry") ? (d?: unknown) => x.emit("retry", d) : undefined;
      },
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
 * `<wui-prompt-attachments>`: PromptAttachments, upgraded in place from the HTML a consumer
 * writes (see the README's reference).
 */
export class WuiPromptAttachmentsElement extends WuiElement<WuiPromptAttachmentsEventMap> {
  static override readonly family: Family = family;

  /** Comma-separated MIME types (`image/*`) or extensions (`.pdf`). */
  declare accept: string | undefined;

  /** The largest a file may be, in bytes. */
  declare maxSize: number | undefined;

  /** The most files the prompt may hold. */
  declare maxFiles: number | undefined;

  /** Several files at once; without, the prompt holds one. */
  declare multiple: boolean;

  declare disabled: boolean;

  /**
   * The attachments now: setting it changes it without an event. Its attribute `attachments` is
   * where it starts (the attachments at first, while it holds its own state).
   */
  declare attachments: readonly PromptAttachment[];
}

/** Registers `<wui-prompt-attachments>`; safe to call more than once. */
export function definePromptAttachments(): void {
  define("wui-prompt-attachments", WuiPromptAttachmentsElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-prompt-attachments": WuiPromptAttachmentsElement;
  }
}
