// Generated from packages/core/src/blueprint/components/time-picker.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d420f728f2940bef
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  timePickerStrings,
} from "@weiui/core";
import { createTimePickerController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import { attr, type Dyn, define, type Family, type Place, w, type X } from "./runtime/element.js";
import { focus } from "./runtime/focus.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { chevronDownIcon, closeIcon } from "./runtime/glyphs.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { part } from "./runtime/nest.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, list, make, text } from "./runtime/render.js";

/** The events `<wui-time-picker>` and its parts dispatch. */
export interface WuiTimePickerEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string | null>;
}

/** TimePicker's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "time-picker",
  root: {
    n: "TimePicker",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-time-picker"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div"],
              q: [
                ["input", "input"],
                ["button", "clear"],
                ["button", "trigger"],
                ["input", "hiddenInput"],
                ["input", "hiddenInput"],
              ],
              r: "control",
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-time-picker__control"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["input", "input"] }, (node: Element) => {
                w(
                  x,
                  node,
                  fieldValidityProps(
                    (x.c.getInputProps?.() ?? {}) as never,
                    ctx(x, "wui-field") as never,
                    formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
                  ),
                  ["wui-time-picker__input"],
                  {
                    a: { placeholder: x.c.getPlaceholder?.() },
                    on: {
                      input: (v: Event) =>
                        x.c.input?.((v?.target as HTMLInputElement | null | undefined)?.value),
                    },
                  },
                );
              });
              if (x.c.canClear?.()) {
                el(
                  x,
                  pl,
                  "5",
                  { m: ["button", "clear"] },
                  (node: Element) => {
                    w(x, node, x.c.getClearProps?.(), ["wui-time-picker__button"]);
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "6", () => closeIcon(x.s.h.ownerDocument)),
                    );
                  },
                );
              } else {
                hide(x, [["button", "clear"]]);
              }
              el(
                x,
                pl,
                "7",
                { m: ["button", "trigger"] },
                (node: Element) => {
                  w(x, node, x.c.getTriggerProps?.(), ["wui-time-picker__button"]);
                },
                (pl: Place) => {
                  advance(
                    pl,
                    make(x, pl, "8", () => chevronDownIcon(x.s.h.ownerDocument)),
                  );
                },
              );
              if (x.p("name") !== undefined) {
                hidden(x, x.c.getHiddenInputProps?.(x.p("name")));
              } else {
                hide(x, [["input", "hiddenInput"]]);
              }
              el(x, pl, "11", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
                w(x, node, undefined, [x.p("required") ? "wui-sr-only" : undefined], {
                  a: {
                    "data-wui-component": "time-picker",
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
                    value: x.c.getValue?.() ?? "",
                  },
                });
                formReset(x, node, "11", () => x.c.reset?.());
              });
              if (x.c.isOpen?.()) {
                part(x, pl, "13", "div", "content", {});
              } else {
              }
            },
          );
        },
      );
    },
    p: {
      id: [2],
      defaultValue: [18, undefined, undefined, "value"],
      min: [2],
      max: [2],
      step: [4, 5],
      clearable: [1, false],
      disabled: [1, false],
      readOnly: [1, false],
      placeholder: [2],
      label: [2],
      required: [1, false],
      name: [2],
      form: [2],
      locale: [2],
    },
    rf: [
      ["element", 0],
      ["control", ["div"]],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [
        focus,
        {
          ap: {
            w: (x: X) => !((x.c.getState?.().focusPending as unknown) === null),
            c: "applyFocus",
          },
        },
      ],
      [
        effects,
        [
          {
            f: (x: X) => x.c.getValue?.() ?? "",
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
      [checks, { c: { label: "TimePicker", visible: "TimePicker" } }],
    ],
  },
  parts: {
    content: {
      n: "TimePickerContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "14",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(), ["wui-time-picker__content"]);
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "15",
              { m: ["div", "list"], q: [["button", "option"]] },
              (node: Element) => {
                w(x, node, x.c.getListProps?.("hour"), ["wui-time-picker__list"]);
              },
              (pl: Place) => {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["choice", v]]));
                    const k1 = JSON.stringify((it(x1, "choice") as unknown as Dyn)?.value);
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.17`,
                      { m: ["button", "option"] },
                      (node: Element) => {
                        w(x1, node, x1.c.getOptionProps?.(it(x1, "choice")), [
                          "wui-time-picker__option",
                        ]);
                      },
                      (pl: Place) => {
                        text(x1, pl, `${k}.${k1}.18`, (it(x1, "choice") as unknown as Dyn)?.label);
                      },
                    );
                  }
                };
                each1(x, pl, "16", x.c.getChoices?.("hour"));
              },
            );
            el(
              x,
              pl,
              "19",
              { m: ["div", "list"], q: [["button", "option"]] },
              (node: Element) => {
                w(x, node, x.c.getListProps?.("minute"), ["wui-time-picker__list"]);
              },
              (pl: Place) => {
                const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["choice", v]]));
                    const k2 = JSON.stringify((it(x2, "choice") as unknown as Dyn)?.value);
                    el(
                      x2,
                      pl,
                      `${k}.${k2}.21`,
                      { m: ["button", "option"] },
                      (node: Element) => {
                        w(x2, node, x2.c.getOptionProps?.(it(x2, "choice")), [
                          "wui-time-picker__option",
                        ]);
                      },
                      (pl: Place) => {
                        text(x2, pl, `${k}.${k2}.22`, (it(x2, "choice") as unknown as Dyn)?.label);
                      },
                    );
                  }
                };
                each2(x, pl, "20", x.c.getChoices?.("minute"));
              },
            );
          },
        );
      },
      rf: [["content", 0]],
      b: [
        [
          layer,
          {
            an: (x: X) => x.ref("control"),
            of: 4,
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
          },
        ],
        [outsidePress, { i: (x: X) => [x.ref("control")] }],
        [checks, { c: { overlay: ["TimePicker"] } }],
      ],
    },
  },
  k: ["clear", "content", "hiddenInput", "input", "list", "option", "root", "trigger"],
  models: { value: [18, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createTimePickerController({
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      min: () => x.p("min"),
      max: () => x.p("max"),
      step: () => x.p("step"),
      clearable: () => x.p("clearable"),
      disabled: () => x.p("disabled"),
      readOnly: () => x.p("readOnly"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      labelledBy: () => attr(x, "aria-labelledby"),
      describedBy: () => attr(x, "aria-describedby"),
      placeholder: () => x.p("placeholder"),
      locale: () => x.p("locale") ?? locale(x.s.h),
      strings: () => timePickerStrings,
    } as never),
  pd: discover,
  cb: binding,
  post: sync,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-time-picker>`: TimePicker, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiTimePickerElement extends WuiFormElement<WuiTimePickerEventMap> {
  static override readonly family: Family = family;

  /**
   * The earliest time that can be chosen, `HH:mm`. Later than `max`, the span goes over midnight.
   */
  declare min: string | undefined;

  /** The latest time that can be chosen, `HH:mm`. */
  declare max: string | undefined;

  declare step: number;

  /** Offers a button that clears the time. */
  declare clearable: boolean;

  declare disabled: boolean;

  /** The time can be read and submitted, not changed. */
  declare readOnly: boolean;

  /** What the field reads with no time. */
  declare placeholder: string | undefined;

  /** Names the field. Without it, the `aria-label` written on the picker. */
  declare label: string | undefined;

  /** The form is invalid while no time is chosen. */
  declare required: boolean;

  /** The name the time is submitted under with a form, as `HH:mm`. */
  declare name: string | undefined;

  /** The BCP 47 locale it writes a time in, with 12 hours or 24. Default: the provider's. */
  declare locale: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the chosen time at first (`HH:mm`, 24 hours), when the picker holds it itself).
   */
  declare value: string | null;
}

/** Registers `<wui-time-picker>`; safe to call more than once. */
export function defineTimePicker(): void {
  define("wui-time-picker", WuiTimePickerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-time-picker": WuiTimePickerElement;
  }
}
