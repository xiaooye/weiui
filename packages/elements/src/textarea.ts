// Generated from packages/core/src/blueprint/components/textarea.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8c308bbd83c776b3
import { textareaStrings } from "@weiui/core";
import { createTextareaController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat } from "./runtime/expr.js";
import { dom, formReset } from "./runtime/hooks.js";
import { hear, ls } from "./runtime/listens.js";
import { measure } from "./runtime/measure.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, text } from "./runtime/render.js";

/** The events `<wui-textarea>` and its parts dispatch. */
export interface WuiTextareaEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
  /**
   * Textarea's `enter`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  enter: CustomEvent<unknown>;
  /**
   * Textarea's `escape`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  escape: CustomEvent<unknown>;
}

/** Textarea's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "textarea",
  root: {
    n: "Textarea",
    r: (x: X, pl: Place) => {
      if (x.p("showCount")) {
        el(
          x,
          pl,
          "2",
          { m: ["div", "wrapper", 1] },
          (node: Element) => {
            w(x, node, x.c.getWrapperProps?.(), ["wui-textarea-wrapper"], { hn: 1 });
          },
          (pl: Place) => {
            el(x, pl, "3", { m: ["textarea", "textarea"], r: "textarea" }, (node: Element) => {
              w(
                x,
                node,
                x.c.getTextareaProps?.(),
                [
                  "wui-input",
                  x.p("showCount") ? "wui-textarea--with-count" : undefined,
                  ({ sm: "wui-input--sm", lg: "wui-input--lg" } as Record<string, string>)[
                    String(x.p("size"))
                  ],
                  ({ bare: "wui-input--bare" } as Record<string, string>)[String(x.p("variant"))],
                ],
                {
                  a: { value: x.c.getValue?.(), maxlength: x.p("maxLength") },
                  on: {
                    input: (v: Event) =>
                      ch(
                        x.s,
                        x.n,
                        "value",
                        (v?.target as HTMLInputElement | null | undefined)?.value,
                      ),
                  },
                  pc: 1,
                  fa: 1,
                },
              );
              dom(node, { defaultValue: x.p("defaultValue") ?? "" });
              formReset(x, node, "3", () => x.c.setValue?.(x.p("defaultValue") ?? ""));
            });
            el(
              x,
              pl,
              "4",
              { m: ["span", "count"] },
              (node: Element) => {
                w(x, node, x.c.getCountProps?.(), ["wui-textarea__count"]);
              },
              (pl: Place) => {
                text(x, pl, "5", x.c.getCountText?.());
              },
            );
          },
        );
      } else {
        el(x, pl, "6", { m: ["textarea", "textarea", 1] }, (node: Element) => {
          w(
            x,
            node,
            x.c.getTextareaProps?.(),
            [
              "wui-input",
              x.p("showCount") ? "wui-textarea--with-count" : undefined,
              ({ sm: "wui-input--sm", lg: "wui-input--lg" } as Record<string, string>)[
                String(x.p("size"))
              ],
              ({ bare: "wui-input--bare" } as Record<string, string>)[String(x.p("variant"))],
            ],
            {
              a: { value: x.c.getValue?.(), maxlength: x.p("maxLength") },
              on: {
                input: (v: Event) =>
                  ch(x.s, x.n, "value", (v?.target as HTMLInputElement | null | undefined)?.value),
              },
              pc: 1,
              fa: 1,
            },
          );
          dom(node, { defaultValue: x.p("defaultValue") ?? "" });
          formReset(x, node, "6", () => x.c.setValue?.(x.p("defaultValue") ?? ""));
        });
        hide(x, [
          ["textarea", "textarea"],
          ["span", "count"],
        ]);
      }
    },
    p: {
      defaultValue: [2, undefined, undefined, "value"],
      maxLength: [4],
      autosize: [1, false],
      minRows: [4, 2],
      maxRows: [4, 10],
      id: [2],
      invalid: [1],
      disabled: [1],
      showCount: [1, false],
      size: [2, "md"],
      variant: [2, "field"],
    },
    o: ["textarea", "textarea", 1],
    fw: ["textarea", "textarea"],
    rf: [
      ["textarea", ["textarea", "textarea"]],
      ["textarea", 0],
    ],
    b: [
      [
        measure,
        {
          r: "contentHeight",
          i: "fit",
          w: (x: X) => x.c.isAutosize?.(),
          s: {
            height: (x: X) => concat((x.i?.get("$m") as unknown as Dyn)?.height, "px"),
            "overflow-y": (x: X) => (x.i?.get("$m") as unknown as Dyn)?.overflowY,
          },
        },
      ],
      [checks, { c: { label: "Textarea", visible: "Textarea" }, f: 1 }],
    ],
  },
  k: ["count", "textarea", "wrapper"],
  models: { value: [2, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createTextareaController({
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      maxLength: () => x.p("maxLength"),
      autosize: () => x.p("autosize"),
      minRows: () => x.p("minRows"),
      maxRows: () => x.p("maxRows"),
      id: () => x.p("id"),
      describedBy: () => attr(x, "aria-describedby"),
      invalid: () => x.p("invalid"),
      disabled: () => x.p("disabled"),
      field: () => ctx(x, "wui-field"),
      get onEnter() {
        return ls(x, "enter") ? (d?: unknown) => x.emit("enter", d) : undefined;
      },
      get onEscape() {
        return ls(x, "escape") ? (d?: unknown) => x.emit("escape", d) : undefined;
      },
      locale: () => locale(x.s.h),
      strings: () => textareaStrings,
    } as never),
  cb: binding,
  h: hear,
  names: ["aria-describedby"],
};

/**
 * `<wui-textarea>`: Textarea, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiTextareaElement extends WuiElement<WuiTextareaEventMap> {
  static override readonly family: Family = family;

  declare maxLength: number | undefined;

  /** The textarea grows with its content, between `minRows` and `maxRows`. */
  declare autosize: boolean;

  declare minRows: number;

  declare maxRows: number;

  /** The owner's verdict on whether the textarea is invalid; without one, the field's. */
  declare invalid: boolean | undefined;

  /** The owner's say on whether the textarea is disabled; without one, the field's. */
  declare disabled: boolean | undefined;

  /** Shows a character count: the length against `maxLength`, when given. */
  declare showCount: boolean;

  /** @remarks Padding and typography scale of the textarea. */
  declare size: "sm" | "md" | "lg";

  /**
   * @remarks `field` has a frame of its own. `bare` is the text alone, for a panel that is all
   * about it.
   */
  declare variant: "field" | "bare";

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-textarea>`; safe to call more than once. */
export function defineTextarea(): void {
  define("wui-textarea", WuiTextareaElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-textarea": WuiTextareaElement;
  }
}
