// Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 18acd5c7efb0703a
import {
  createPromptInputController,
  type PromptSubmitDetails,
  supportsFieldSizing,
} from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import { ctx } from "../runtime/context.js";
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
import { sendIcon, stopIcon } from "../runtime/glyphs.js";
import { measure } from "../runtime/measure.js";
import { binding, ch, ov } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { advance, el, make, slot, text } from "../runtime/render.js";

/** The events `<wui-prompt-input>` and its parts dispatch. */
export interface WuiPromptInputEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
  /**
   * `onSubmit` as an event, for a page that sets no property: dispatched on its element each time
   * PromptInput hands a value over, before the `onSubmit` set (if any) is called, with the value
   * and the fields of its details as the detail; it bubbles.
   */
  "prompt-submit": CustomEvent<{ value: string } & PromptSubmitDetails>;
  /**
   * PromptInput's `stop`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  stop: CustomEvent<unknown>;
}

/** PromptInput's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "prompt-input",
  root: {
    n: "PromptInput",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["form", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [], { fa: 1 });
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: {
      id: [2],
      defaultValue: [2, "", undefined, "value"],
      label: [2],
      onSubmit: [16],
      streaming: [1, false],
      submitWhileStreaming: [1, false],
      submitKey: [2, "enter"],
      attached: [1],
      attachmentsPending: [1],
      minRows: [4, 1],
      maxRows: [4, 8],
      maxLength: [4],
      disabled: [1, false],
      clearOnSubmit: [1, true],
    },
    o: ["form", "root", 1],
    sl: { default: [["form", "root", 1]] },
  },
  parts: {
    textarea: {
      n: "PromptInputTextarea",
      r: (x: X, pl: Place) => {
        el(x, pl, "3", { m: ["textarea", "textarea", 1] }, (node: Element) => {
          w(x, node, x.c.getTextareaProps?.(), []);
        });
        if (x.p("hint")) {
          part(x, pl, "5", "div", "hint", {});
        } else {
        }
      },
      fr: 1,
      p: { hint: [1, true] },
      rf: [["textarea", 0]],
      b: [
        [
          measure,
          {
            r: "contentHeight",
            i: "fit",
            w: () => !supportsFieldSizing(),
            s: {
              height: (x: X) => concat((x.i?.get("$m") as unknown as Dyn)?.height, "px"),
              "overflow-y": (x: X) => (x.i?.get("$m") as unknown as Dyn)?.overflowY,
            },
          },
        ],
        [checks, { c: { label: "PromptInputTextarea", visible: "PromptInputTextarea" } }],
      ],
    },
    hint: {
      n: "PromptInputHint",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "6",
          { m: ["div", "hint", 1] },
          (node: Element) => {
            w(x, node, x.c.getHintProps?.(), ["wui-sr-only"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "8", x.c.getHintText?.());
            });
          },
        );
      },
      sl: { default: [["div", "hint", 1]] },
    },
    toolbar: {
      n: "PromptInputToolbar",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "9",
          { m: ["div", "toolbar", 1] },
          (node: Element) => {
            w(x, node, x.c.getToolbarProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "toolbar", 1]] },
    },
    submit: {
      n: "PromptInputSubmit",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "11",
          { m: ["button", "submit", 1] },
          (node: Element) => {
            w(x, node, x.c.getSubmitProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              if ((x.c.getSubmitState?.() as unknown) === "streaming") {
                advance(
                  pl,
                  make(x, pl, "14", () => stopIcon(x.s.h.ownerDocument)),
                );
              } else {
                advance(
                  pl,
                  make(x, pl, "15", () => sendIcon(x.s.h.ownerDocument)),
                );
              }
            });
          },
        );
      },
      b: [[checks, { c: { name: "PromptInputSubmit", visible: "PromptInputSubmit" } }]],
      sl: { default: [["button", "submit", 1]] },
    },
  },
  k: ["hint", "root", "submit", "textarea", "toolbar"],
  models: { value: [2, "value-change", (x: X) => x.c.getState?.().value, "defaultValue"] },
  ctl: (x: X) =>
    createPromptInputController({
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      label: () => x.p("label"),
      get onSubmit() {
        const given = x.p("onSubmit") as ((...args: unknown[]) => unknown) | undefined;
        return (value: unknown, details: unknown) => {
          x.emit("prompt-submit", { value, ...(details as object) });
          return given?.(value, details);
        };
      },
      onStop: (d?: unknown) => x.emit("stop", d),
      streaming: () => x.p("streaming"),
      submitWhileStreaming: () => x.p("submitWhileStreaming"),
      submitKey: () => x.p("submitKey"),
      attached: () => x.p("attached"),
      attachmentsPending: () => x.p("attachmentsPending"),
      minRows: () => x.p("minRows"),
      maxRows: () => x.p("maxRows"),
      maxLength: () => x.p("maxLength"),
      disabled: () => x.p("disabled"),
      clearOnSubmit: () => x.p("clearOnSubmit"),
      attachments: () => ctx(x, "wui-prompt-attachments"),
      trigger: () => ctx(x, "wui-prompt-trigger"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-prompt-input>`: PromptInput, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiPromptInputElement extends WuiElement<WuiPromptInputEventMap> {
  static override readonly family: Family = family;

  /** The textarea's accessible name. */
  declare label: string | undefined;

  /**
   * Sends the text, with the attachments of its `attachments`. It may answer `false` to veto the
   * send: the text stays as it is. A promise is waited on: if it rejects or resolves to `false`,
   * the text comes back into a textarea that is still empty. Anything else is a send, and so is
   * no `onSubmit` at all: a send that is done at once, as a form without a handler is.
   */
  declare onSubmit: ((value: string, details: PromptSubmitDetails) => unknown) | undefined;

  /** A response is streaming: the button is Stop, and sending waits. */
  declare streaming: boolean;

  /** Enter sends even while a response streams. */
  declare submitWhileStreaming: boolean;

  declare submitKey: "enter" | "mod-enter";

  /** Files are attached: a prompt with no text may be sent. */
  declare attached: boolean | undefined;

  /** Attachments are still uploading: sending waits. */
  declare attachmentsPending: boolean | undefined;

  declare minRows: number;

  declare maxRows: number;

  declare maxLength: number | undefined;

  /** Nothing can be typed or sent; the text stays readable and focusable. */
  declare disabled: boolean;

  /** The text is emptied once it is sent. */
  declare clearOnSubmit: boolean;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-prompt-input>`; safe to call more than once. */
export function definePromptInput(): void {
  define("wui-prompt-input", WuiPromptInputElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-prompt-input": WuiPromptInputElement;
  }
}
