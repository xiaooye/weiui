// Generated from packages/core/src/blueprint/components/input-number.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ef11385f7f70852d
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  inputNumberStrings,
} from "@weiui/core";
import { createInputNumberController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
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
import { concat, method } from "./runtime/expr.js";
import { dom, formReset } from "./runtime/hooks.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, lit, slot, slotted } from "./runtime/render.js";

/** The events `<wui-input-number>` and its parts dispatch. */
export interface WuiInputNumberEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<number>;
}

/** InputNumber's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "input-number",
  root: {
    n: "InputNumber",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-input-number"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["button", "decrementTrigger"] },
            (node: Element) => {
              w(x, node, x.c.getDecrementTriggerProps?.(), ["wui-input-number__btn"]);
            },
            (pl: Place) => {
              lit(x, pl, "3", "−");
            },
          );
          if (slotted(x, "prefix")) {
            el(
              x,
              pl,
              "5",
              { m: ["span"], sl: ["prefix"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-input-number__affix"]);
              },
              (pl: Place) => {
                slot(x, pl, "prefix");
              },
            );
          } else {
          }
          el(x, pl, "7", { m: ["input", "input"], r: "input" }, (node: Element) => {
            w(
              x,
              node,
              fieldValidityProps(
                (x.c.getInputProps?.() ?? {}) as never,
                ctx(x, "wui-field") as never,
                formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
              ),
              ["wui-input-number__input"],
              {
                on: {
                  input: (v: Event) =>
                    x.c.input?.((v?.target as HTMLInputElement | null | undefined)?.value),
                },
                pc: 1,
              },
            );
            dom(node, { defaultValue: x.c.format?.(x.p("defaultValue") ?? 0) });
            formReset(x, node, "7", () => x.c.reset?.());
          });
          if (slotted(x, "suffix")) {
            el(
              x,
              pl,
              "9",
              { m: ["span"], sl: ["suffix"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-input-number__affix"]);
              },
              (pl: Place) => {
                slot(x, pl, "suffix");
              },
            );
          } else {
          }
          el(
            x,
            pl,
            "11",
            { m: ["button", "incrementTrigger"] },
            (node: Element) => {
              w(x, node, x.c.getIncrementTriggerProps?.(), ["wui-input-number__btn"]);
            },
            (pl: Place) => {
              lit(x, pl, "12", "+");
            },
          );
          if (x.p("name") !== undefined) {
            el(x, pl, "14", { m: ["input", "hiddenInput"] }, (node: Element) => {
              w(x, node, undefined, [], {
                a: {
                  "data-wui-component": "input-number",
                  "data-part": "hiddenInput",
                  type: "hidden",
                  name: x.p("name"),
                  form: x.p("form"),
                  value: concat(x.c.getValue?.()),
                  disabled: x.p("disabled"),
                },
              });
            });
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "15", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "input-number",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getInputProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: x.p("disabled"),
                value: concat(x.c.getValue?.()),
              },
            });
          });
        },
      );
    },
    p: {
      id: [2],
      min: [4],
      max: [4],
      step: [4, 1],
      defaultValue: [4, 0, undefined, "value"],
      disabled: [1, false],
      formatOptions: [16],
      formatValueText: [16],
      name: [2],
      required: [1, false],
      form: [2],
      locale: [2],
    },
    rf: [
      ["input", ["input", "input"]],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => concat(x.c.getValue?.()),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
      [checks, { c: { label: "InputNumber", visible: "InputNumber" } }],
    ],
    sl: { prefix: [["div", "root", 1]], suffix: [["div", "root", 1]] },
    pe: [
      ["button", "decrementTrigger"],
      ["input", "input"],
      ["button", "incrementTrigger"],
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  k: ["decrementTrigger", "hiddenInput", "incrementTrigger", "input", "root"],
  models: { value: [4, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createInputNumberController({
      id: x.s.id(),
      min: () => x.p("min"),
      max: () => x.p("max"),
      step: () => x.p("step"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      disabled: () => x.p("disabled"),
      formatOptions: () => x.p("formatOptions"),
      get formatValueText() {
        return x.p("formatValueText");
      },
      label: () => attr(x, "aria-label") ?? (ctx(x, "wui-field") ? null : undefined),
      labelledBy: () => attr(x, "aria-labelledby"),
      describedBy: () => attr(x, "aria-describedby"),
      inputId: () => (method(ctx(x, "wui-field"), "getIds") as unknown as Dyn)?.control,
      locale: () => x.p("locale") ?? locale(x.s.h),
      strings: () => inputNumberStrings,
    } as never),
  cb: binding,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-input-number>`: InputNumber, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiInputNumberElement extends WuiElement<WuiInputNumberEventMap> {
  static override readonly family: Family = family;

  /** No bound below while it gives none. */
  declare min: number | undefined;

  /** No bound above while it gives none. */
  declare max: number | undefined;

  /** How far the arrow keys and the triggers move the number. */
  declare step: number;

  declare disabled: boolean;

  /** How the number is formatted: `Intl.NumberFormat`'s options. None shows the plain number. */
  declare formatOptions: Intl.NumberFormatOptions | undefined;

  /** The words for a number, for `aria-valuetext`; none uses the formatted number, if formatted. */
  declare formatValueText: ((value: number) => string) | undefined;

  /** The name the value is submitted under with a form: a hidden input carries it. */
  declare name: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /** The ID of the form the value is submitted with, when not the one it is in. */
  declare form: string | undefined;

  /** The locale it writes numbers in (BCP 47). Default: its provider's. */
  declare locale: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the number at first, when the control holds it itself).
   */
  declare value: number;
}

/** Registers `<wui-input-number>`; safe to call more than once. */
export function defineInputNumber(): void {
  define("wui-input-number", WuiInputNumberElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-input-number": WuiInputNumberElement;
  }
}
