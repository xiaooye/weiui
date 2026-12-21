// Generated from packages/core/src/blueprint/components/input-otp.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 811f3abe41e531cc
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  inputOTPStrings,
  type OtpPattern,
} from "@weiui/core";
import { createInputOTPController } from "@weiui/core/controllers";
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
import { math, range } from "./runtime/expr.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit } from "./runtime/render.js";

/** The events `<wui-input-otp>` and its parts dispatch. */
export interface WuiInputOTPEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
}

/** InputOTP's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "input-otp",
  root: {
    n: "InputOTP",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-input-otp"]);
        },
        (pl: Place) => {
          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
            for (const v of list(of)) {
              const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["position", v]]));
              const k1 = JSON.stringify(it(x1, "position"));
              el(x1, pl, `${k}.${k1}.3`, { m: ["input", "slot"] }, (node: Element) => {
                w(
                  x1,
                  node,
                  fieldValidityProps(
                    (x1.c.getSlotProps?.(math("-", it(x1, "position"), 1)) ?? {}) as never,
                    ctx(x1, "wui-field") as never,
                    formFieldInvalid(ctx(x1, "wui-form") as never, x1.p("name") as never) as never,
                  ),
                  ["wui-input-otp__slot"],
                );
              });
              if (x1.c.hasSeparatorAfter?.(math("-", it(x1, "position"), 1))) {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.5`,
                  { m: ["span", "separator"] },
                  (node: Element) => {
                    w(x1, node, x1.c.getSeparatorProps?.(), ["wui-input-otp__separator"]);
                  },
                  (pl: Place) => {
                    lit(x1, pl, `${k}.${k1}.6`, "-");
                  },
                );
              } else {
                hide(x1, [["span", "separator"]]);
              }
            }
          };
          each1(x, pl, "2", range(x.c.getLength?.()));
          if (x.p("name") !== undefined) {
            el(x, pl, "8", { m: ["input", "hiddenInput"] }, (node: Element) => {
              w(x, node, undefined, [], {
                a: {
                  "data-wui-component": "input-otp",
                  "data-part": "hiddenInput",
                  type: "hidden",
                  name: x.p("name"),
                  form: x.p("form"),
                  value: math(
                    "\u003c",
                    (x.c.getValue?.() as unknown as Dyn)?.length,
                    x.c.getLength?.(),
                  )
                    ? ""
                    : x.c.getValue?.(),
                  disabled: x.p("disabled"),
                },
              });
            });
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "9", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
              a: {
                "data-wui-component": "input-otp",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getRootProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                "data-required": x.p("required") ? "" : undefined,
                type: x.p("required") ? "text" : "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                required: x.p("required"),
                disabled: x.p("disabled"),
                value: math(
                  "\u003c",
                  (x.c.getValue?.() as unknown as Dyn)?.length,
                  x.c.getLength?.(),
                )
                  ? ""
                  : x.c.getValue?.(),
              },
            });
            formReset(x, node, "9", () => x.c.reset?.());
          });
        },
      );
    },
    p: {
      id: [2],
      length: [4, 6],
      defaultValue: [2, undefined, undefined, "value"],
      pattern: [18],
      groups: [12],
      disabled: [1, false],
      onComplete: [16],
      name: [2],
      required: [1, false],
      form: [2],
    },
    rf: [["formAnchor", ["input", "hiddenInput"]]],
    b: [
      [
        effects,
        [
          {
            f: (x: X) =>
              math("\u003c", (x.c.getValue?.() as unknown as Dyn)?.length, x.c.getLength?.())
                ? ""
                : x.c.getValue?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
    ],
  },
  k: ["hiddenInput", "root", "separator", "slot"],
  models: { value: [2, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createInputOTPController({
      id: x.s.id(),
      length: () => x.p("length"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      pattern: () => x.p("pattern"),
      groups: () => x.p("groups"),
      disabled: () => x.p("disabled"),
      get onComplete() {
        return x.p("onComplete");
      },
      label: () => attr(x, "aria-label"),
      field: () => ctx(x, "wui-field"),
      locale: () => locale(x.s.h),
      strings: () => inputOTPStrings,
    } as never),
  cb: binding,
  names: ["aria-label"],
};

/**
 * `<wui-input-otp>`: InputOTP, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiInputOTPElement extends WuiElement<WuiInputOTPEventMap> {
  static override readonly family: Family = family;

  /** How many slots there are. */
  declare length: number;

  declare pattern: OtpPattern | undefined;

  /** Sizes of the visual groups the slots fall into, as `[3, 3]`. */
  declare groups: readonly number[] | undefined;

  declare disabled: boolean;

  /** Called with the whole value when an entry fills every slot. */
  declare onComplete: ((value: string) => void) | undefined;

  /** The name the value is submitted under with a form: a hidden input carries it. */
  declare name: string | undefined;

  /** The form is invalid while no value is chosen. */
  declare required: boolean;

  /** The ID of the form the value is submitted with, when not the one it is in. */
  declare form: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, while it holds its own state).
   */
  declare value: string;
}

/** Registers `<wui-input-otp>`; safe to call more than once. */
export function defineInputOTP(): void {
  define("wui-input-otp", WuiInputOTPElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-input-otp": WuiInputOTPElement;
  }
}
