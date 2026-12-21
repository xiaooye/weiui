// Generated from packages/core/src/blueprint/components/field.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d8f163dfd406c40e
import { fieldStrings, formStrings, messageOf, type StandardSchemaV1 } from "@weiui/core";
import { createFieldController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { binding } from "./runtime/models.js";
import { discover, of } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, hide, lit, slot, text } from "./runtime/render.js";

/** The events `<wui-field>` and its parts dispatch. */
export interface WuiFieldEventMap extends HTMLElementEventMap {}

/** Field's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "field",
  root: {
    n: "Field",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-field"]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if ((x.c.getStatus?.() as unknown as Dyn)?.hasError) {
            el(
              x,
              pl,
              "4",
              { m: ["p", "error"] },
              (node: Element) => {
                w(x, node, x.c.getErrorProps?.(), ["wui-field__error"]);
              },
              (pl: Place) => {
                text(x, pl, "5", (x.c.getStatus?.() as unknown as Dyn)?.error);
              },
            );
          } else {
            hide(x, [["p", "error"]]);
          }
          if (
            !(x.c.getStatus?.() as unknown as Dyn)?.hasError &&
            (x.c.getStatus?.() as unknown as Dyn)?.hasSuccessMessage
          ) {
            el(
              x,
              pl,
              "7",
              { m: ["p", "success"] },
              (node: Element) => {
                w(x, node, x.c.getSuccessProps?.(), ["wui-field__success"]);
              },
              (pl: Place) => {
                text(x, pl, "8", messageOf(x.p("success") as never));
              },
            );
          } else {
            hide(x, [["p", "success"]]);
          }
          if ((x.c.getStatus?.() as unknown as Dyn)?.validating) {
            el(
              x,
              pl,
              "10",
              { m: ["p", "validating"] },
              (node: Element) => {
                w(x, node, x.c.getValidatingProps?.(), ["wui-field__validating"]);
              },
              (pl: Place) => {
                text(x, pl, "11", fieldStrings.validating);
              },
            );
          } else {
            hide(x, [["p", "validating"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      error: [2],
      success: [3, false],
      validating: [1, false],
      required: [1, false],
      disabled: [1, false],
      name: [2],
      validate: [16],
    },
    b: [[effects, [{ f: (x: X) => x.p("name"), run: (x: X) => x.c.connect?.() }]]],
    sl: { default: [["div", "root", 1]] },
    pe: [
      ["p", "error"],
      ["p", "success"],
      ["p", "validating"],
    ],
  },
  parts: {
    label: {
      n: "FieldLabel",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "12",
          { m: ["label", "label", 1] },
          (node: Element) => {
            w(x, node, x.c.getLabelProps?.(), ["wui-label"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
            if ((x.c.getStatus?.() as unknown as Dyn)?.required) {
              el(
                x,
                pl,
                "15",
                { m: ["span", "required"] },
                (node: Element) => {
                  w(x, node, x.c.getRequiredMarkProps?.(), ["wui-label__required"]);
                },
                (pl: Place) => {
                  lit(x, pl, "16", "*");
                },
              );
            } else {
              hide(x, [["span", "required"]]);
            }
          },
        );
      },
      sl: { default: [["label", "label", 1]] },
      pe: [["span", "required"]],
    },
    description: {
      n: "FieldDescription",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "17",
          { m: ["p", "description", 1] },
          (node: Element) => {
            w(x, node, x.c.getDescriptionProps?.(), ["wui-field__description"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["p", "description", 1]] },
    },
    control: {
      n: "FieldControl",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "19",
          { m: ["div", "control", 1] },
          (node: Element) => {
            w(x, node, x.c.getControlWrapperProps?.(), []);
          },
          (pl: Place) => {
            el(x, pl, "20", { t: 0, m: ["*"] }, (node: Element) => {
              w(x, node, x.c.getControlProps?.(), []);
            });
          },
        );
      },
    },
  },
  k: ["control", "description", "error", "label", "required", "root", "success", "validating"],
  ctl: (x: X) =>
    createFieldController({
      id: () => x.s.id(),
      error: () => x.p("error"),
      success: () => x.p("success"),
      validating: () => x.p("validating"),
      required: () => x.p("required"),
      disabled: () => x.p("disabled"),
      hasDescription: () => of(x.s, "FieldDescription").length > 0,
      labelled: () => of(x.s, "FieldLabel").length > 0,
      form: () => ctx(x, "wui-form"),
      name: () => x.p("name"),
      validate: () => x.p("validate"),
      strings: () => formStrings,
      locale: () => locale(x.s.h),
    } as never),
  pd: discover,
  cb: binding,
};

/**
 * `<wui-field>`: Field, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiFieldElement extends WuiElement<WuiFieldEventMap> {
  static override readonly family: Family = family;

  /** The error message. A field with one is invalid, and shows it. */
  declare error: string | undefined;

  /** `true`, or a message: the field reports success. An error takes its place. */
  declare success: boolean | string | undefined;

  /** A check is pending. */
  declare validating: boolean;

  declare required: boolean;

  /** Disables the field's control. */
  declare disabled: boolean;

  /** The `name` of the field's control: what its form's values and errors are keyed by. */
  declare name: string | undefined;

  /**
   * What the field's value must be: a Standard Schema (Zod, Valibot, ArkType …). In a form, it is
   * checked with the form; a lone field checks it itself, first as focus leaves the control, then
   * as it changes once it shows an error. An `error` given directly still wins.
   */
  declare validate: StandardSchemaV1 | undefined;
}

/** Registers `<wui-field>`; safe to call more than once. */
export function defineField(): void {
  define("wui-field", WuiFieldElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-field": WuiFieldElement;
  }
}
