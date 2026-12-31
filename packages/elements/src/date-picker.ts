// Generated from packages/core/src/blueprint/components/date-picker.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 305453c604757d81
import {
  announceFormValue,
  type CalendarGranularity,
  type CalendarMode,
  type CalendarRange,
  type CalendarWeekday,
  type DatePickerPreset,
  datePickerStrings,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
} from "@weiui/core";
import { createDatePickerController } from "@weiui/core/controllers";
import { defineCalendar } from "./calendar.js";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { days } from "./runtime/day.js";
import { effects } from "./runtime/effects.js";
import { attr, type Dyn, define, type Family, type Place, w, type X } from "./runtime/element.js";
import { empty } from "./runtime/expr.js";
import { focus } from "./runtime/focus.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { formReset } from "./runtime/hooks.js";
import { it } from "./runtime/item.js";
import { layer } from "./runtime/layer.js";
import { binding, ch, ov } from "./runtime/models.js";
import { nest, part } from "./runtime/nest.js";
import { outsidePress } from "./runtime/outside.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, slot, text } from "./runtime/render.js";

/** The events `<wui-date-picker>` and its parts dispatch. */
export interface WuiDatePickerEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<Date | null>;
  /**
   * DatePicker asks before a press outside closes it, dispatched on its element with the DOM
   * event as its detail; it bubbles. Cancelable: preventing it refuses the step.
   */
  "interact-outside": CustomEvent<MouseEvent>;
}

/** DatePicker's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "date-picker",
  root: {
    n: "DatePicker",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-date-picker"]);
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
                ["button", "clear"],
                ["input", "hiddenInput"],
                ["input", "hiddenInput"],
              ],
              sl: ["topSlot"],
              r: "control",
            },
            undefined,
            (pl: Place) => {
              if ((x.p("variant") as unknown) === "input") {
                el(
                  x,
                  pl,
                  "4",
                  {
                    m: ["div"],
                    q: [
                      ["input", "input"],
                      ["button", "clear"],
                    ],
                    r: "inputWrapper",
                  },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-date-picker__input-wrapper"]);
                  },
                  (pl: Place) => {
                    el(x, pl, "5", { m: ["input", "input"] }, (node: Element) => {
                      w(
                        x,
                        node,
                        fieldValidityProps(
                          (x.c.getInputProps?.() ?? {}) as never,
                          ctx(x, "wui-field") as never,
                          formFieldInvalid(
                            ctx(x, "wui-form") as never,
                            x.p("name") as never,
                          ) as never,
                        ),
                        ["wui-date-picker__input"],
                        {
                          a: { placeholder: x.c.getPlaceholder?.() },
                          on: {
                            input: (v: Event) =>
                              x.c.input?.(
                                (v?.target as HTMLInputElement | null | undefined)?.value,
                              ),
                          },
                        },
                      );
                    });
                    if (x.c.canClear?.()) {
                      el(
                        x,
                        pl,
                        "7",
                        { m: ["button", "clear"] },
                        (node: Element) => {
                          w(x, node, x.c.getClearProps?.(), ["wui-date-picker__clear"]);
                        },
                        (pl: Place) => {
                          lit(x, pl, "8", "×");
                        },
                      );
                    } else {
                      hide(x, [["button", "clear"]]);
                    }
                  },
                );
                hide(x, [
                  ["button", "trigger"],
                  ["button", "clear"],
                ]);
              } else {
                el(
                  x,
                  pl,
                  "9",
                  {
                    m: ["div"],
                    q: [
                      ["button", "trigger"],
                      ["button", "clear"],
                    ],
                  },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-date-picker__trigger-row"]);
                  },
                  (pl: Place) => {
                    el(
                      x,
                      pl,
                      "10",
                      { m: ["button", "trigger"], r: "trigger" },
                      (node: Element) => {
                        w(
                          x,
                          node,
                          fieldValidityProps(
                            (x.c.getTriggerProps?.() ?? {}) as never,
                            ctx(x, "wui-field") as never,
                            formFieldInvalid(
                              ctx(x, "wui-form") as never,
                              x.p("name") as never,
                            ) as never,
                          ),
                          ["wui-date-picker__trigger"],
                        );
                      },
                      (pl: Place) => {
                        if (!((x.c.getText?.() as unknown) === "")) {
                          text(x, pl, "12", x.c.getText?.());
                        } else {
                          el(
                            x,
                            pl,
                            "13",
                            { m: ["span"] },
                            (node: Element) => {
                              w(x, node, undefined, ["wui-date-picker__placeholder"]);
                            },
                            (pl: Place) => {
                              text(x, pl, "14", x.c.getPlaceholder?.());
                            },
                          );
                        }
                      },
                    );
                    if (x.c.canClear?.()) {
                      el(
                        x,
                        pl,
                        "16",
                        { m: ["button", "clear"] },
                        (node: Element) => {
                          w(x, node, x.c.getClearProps?.(), ["wui-date-picker__clear"]);
                        },
                        (pl: Place) => {
                          lit(x, pl, "17", "×");
                        },
                      );
                    } else {
                      hide(x, [["button", "clear"]]);
                    }
                  },
                );
                hide(x, [
                  ["input", "input"],
                  ["button", "clear"],
                ]);
              }
              if (x.p("name") !== undefined) {
                hidden(x, x.c.getHiddenInputProps?.(x.p("name")));
              } else {
                hide(x, [["input", "hiddenInput"]]);
              }
              el(x, pl, "20", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
                w(x, node, undefined, [], {
                  a: {
                    "data-wui-component": "date-picker",
                    "data-part": "hiddenInput",
                    "data-wui-name": x.p("name"),
                    "data-wui-control":
                      (x.p("variant") as unknown) === "input"
                        ? ((x.c.getInputProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)
                            ?.id
                        : (
                            (x.c.getTriggerProps?.() as unknown as Dyn)
                              ?.attributes as unknown as Dyn
                          )?.id,
                    type: "hidden",
                    form: x.p("form"),
                    tabindex: "-1",
                    "aria-hidden": "true",
                    autocomplete: "off",
                    disabled: false,
                    value: formValueText(
                      (
                        (x.c.getHiddenInputProps?.(x.p("name")) as unknown as Dyn)
                          ?.attributes as unknown as Dyn
                      )?.value as never,
                    ),
                  },
                });
                formReset(x, node, "20", () => x.c.reset?.());
              });
              if (x.c.isOpen?.()) {
                part(x, pl, "22", "div", "content", {}, (pl: Place) => {
                  slot(x, pl, "topSlot");
                });
              } else {
              }
            },
          );
        },
      );
    },
    p: {
      id: [2],
      mode: [2, "single"],
      granularity: [2, "day"],
      defaultValue: [32, undefined, undefined, "value"],
      range: [24],
      onRangeChange: [16],
      openEnded: [1, false],
      disabled: [1, false],
      readOnly: [1, false],
      placeholder: [2],
      clearable: [1, false],
      min: [32],
      max: [32],
      isDateDisabled: [16],
      variant: [2, "trigger"],
      label: [2],
      presets: [24],
      firstDayOfWeek: [4, 0],
      monthChoice: [1, false],
      name: [2],
      form: [2],
      locale: [2],
    },
    rf: [
      ["element", 0],
      ["control", ["div"]],
      ["inputWrapper", ["div"]],
      ["trigger", ["button", "trigger"]],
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
            f: (x: X) =>
              formValueText(
                (
                  (x.c.getHiddenInputProps?.(x.p("name")) as unknown as Dyn)
                    ?.attributes as unknown as Dyn
                )?.value as never,
              ),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
      [checks, { c: { label: "DatePicker", visible: "DatePicker" } }],
    ],
    sl: { topSlot: [["div", "root", 1]] },
    pe: [
      ["input", "input"],
      ["button", "clear"],
      ["button", "trigger"],
      ["button", "clear"],
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  parts: {
    content: {
      n: "DatePickerContent",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "24",
          { m: ["div", "content", 1] },
          (node: Element) => {
            w(x, node, x.c.getContentProps?.(), ["wui-date-picker__dropdown"]);
          },
          (pl: Place) => {
            slot(x, pl, "default");
            if (!empty(x.s.p(x.s.r, "presets") ?? [])) {
              el(
                x,
                pl,
                "27",
                { m: ["div", "presets"], q: [["button", "preset"]] },
                (node: Element) => {
                  w(x, node, x.c.getPresetsProps?.(), ["wui-date-picker__presets"]);
                },
                (pl: Place) => {
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["preset", v]]));
                      const k1 = JSON.stringify((it(x1, "preset") as unknown as Dyn)?.label);
                      el(
                        x1,
                        pl,
                        `${k}.${k1}.29`,
                        { m: ["button", "preset"] },
                        (node: Element) => {
                          w(
                            x1,
                            node,
                            x1.c.getPresetProps?.((it(x1, "preset") as unknown as Dyn)?.value),
                            ["wui-date-picker__preset"],
                          );
                        },
                        (pl: Place) => {
                          text(
                            x1,
                            pl,
                            `${k}.${k1}.30`,
                            (it(x1, "preset") as unknown as Dyn)?.label,
                          );
                        },
                      );
                    }
                  };
                  each1(x, pl, "28", x.s.p(x.s.r, "presets") ?? []);
                },
              );
            } else {
              hide(x, [
                ["div", "presets"],
                ["button", "preset"],
              ]);
            }
            nest(
              x,
              pl,
              "31",
              "wui-calendar",
              {
                value: x.c.getValue?.(),
                range: x.c.getRange?.(),
                mode: x.s.p(x.s.r, "mode"),
                granularity: x.s.p(x.s.r, "granularity"),
                openEnded: x.s.p(x.s.r, "openEnded"),
                locale: x.s.p(x.s.r, "locale"),
                autoFocus: !((x.s.p(x.s.r, "variant") as unknown) === "input"),
                min: x.s.p(x.s.r, "min"),
                max: x.s.p(x.s.r, "max"),
                isDateDisabled: x.s.p(x.s.r, "isDateDisabled"),
                firstDayOfWeek: x.s.p(x.s.r, "firstDayOfWeek"),
                monthChoice: x.s.p(x.s.r, "monthChoice"),
                onRangeChange: (v: unknown) =>
                  (
                    ((...a: unknown[]) => x.c.chooseRange?.(...a)) as
                      | ((v: unknown) => unknown)
                      | undefined
                  )?.(v),
              },
              {
                "value-change": (v: unknown) =>
                  (
                    ((...a: unknown[]) => x.c.choose?.(...a)) as
                      | ((v: unknown) => unknown)
                      | undefined
                  )?.(v),
              },
            );
            if (!((x.c.getOpenDay?.() as unknown) === null)) {
              el(
                x,
                pl,
                "33",
                {
                  m: ["div"],
                  q: [
                    ["button", "openEnd"],
                    ["button", "openEnd"],
                  ],
                },
                (node: Element) => {
                  w(x, node, undefined, ["wui-date-picker__presets"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "34",
                    { m: ["button", "openEnd"] },
                    (node: Element) => {
                      w(x, node, x.c.getOpenEndProps?.("start"), ["wui-date-picker__preset"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "35", x.c.getOpenEndLabel?.("start"));
                    },
                  );
                  el(
                    x,
                    pl,
                    "36",
                    { m: ["button", "openEnd"] },
                    (node: Element) => {
                      w(x, node, x.c.getOpenEndProps?.("end"), ["wui-date-picker__preset"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "37", x.c.getOpenEndLabel?.("end"));
                    },
                  );
                },
              );
            } else {
              hide(x, [
                ["button", "openEnd"],
                ["button", "openEnd"],
              ]);
            }
          },
        );
      },
      rf: [["content", 0]],
      b: [
        [
          layer,
          {
            an: (x: X) =>
              (x.s.p(x.s.r, "variant") as unknown) === "input"
                ? x.ref("inputWrapper")
                : x.ref("trigger"),
            of: 4,
            di:
              (x: X) =>
              (...a: unknown[]) =>
                x.c.close?.(...a),
          },
        ],
        [outsidePress, { i: (x: X) => [x.ref("control")], k: "interact-outside", r: true }],
        [checks, { c: { overlay: ["DatePicker"] } }],
      ],
      sl: { default: [["div", "content", 1]] },
      pe: [
        ["div", "presets"],
        ["button", "preset"],
        ["button", "openEnd"],
        ["button", "openEnd"],
      ],
    },
  },
  k: [
    "clear",
    "content",
    "hiddenInput",
    "input",
    "openEnd",
    "preset",
    "presets",
    "root",
    "trigger",
  ],
  models: { value: [32, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createDatePickerController({
      id: x.s.id(),
      mode: () => x.p("mode"),
      granularity: () => x.p("granularity"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      range: () => x.p("range"),
      get onRangeChange() {
        return x.p("onRangeChange");
      },
      openEnded: () => x.p("openEnded"),
      disabled: () => x.p("disabled"),
      readOnly: () => x.p("readOnly"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      labelledBy: () => attr(x, "aria-labelledby"),
      describedBy: () => attr(x, "aria-describedby"),
      placeholder: () => x.p("placeholder"),
      clearable: () => x.p("clearable"),
      min: () => x.p("min"),
      max: () => x.p("max"),
      get isDateDisabled() {
        return x.p("isDateDisabled");
      },
      locale: () => x.p("locale") ?? locale(x.s.h),
      strings: () => datePickerStrings,
    } as never),
  pd: discover,
  cb: binding,
  dy: days,
  post: sync,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-date-picker>`: DatePicker, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiDatePickerElement extends WuiFormElement<WuiDatePickerEventMap> {
  static override readonly family: Family = family;

  declare mode: CalendarMode;

  declare granularity: CalendarGranularity;

  /** The owner's span, in range mode, for an owner that holds it itself. */
  declare range: CalendarRange | undefined;

  /**
   * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
   * With `openEnded`, also with a span of one end, and cleared with none: the others are `null`.
   */
  declare onRangeChange: ((range: CalendarRange) => void) | undefined;

  /**
   * A span may have one end only: after the first day the popup offers it as the start or as the
   * end of a span with no other.
   */
  declare openEnded: boolean;

  declare disabled: boolean;

  /** The date can be read and submitted, not changed. */
  declare readOnly: boolean;

  /** What the trigger, or the field, reads with no date. */
  declare placeholder: string | undefined;

  /** Offers a button that clears the date. */
  declare clearable: boolean;

  /** The earliest date that can be chosen, by the day: typed text before it is not taken either. */
  declare min: Date | undefined;

  /** The latest date that can be chosen, by the day. */
  declare max: Date | undefined;

  /** A rule ruling out any other date: typed text for one is not taken either. */
  declare isDateDisabled: ((date: Date) => boolean) | undefined;

  /**
   * `trigger`: a button reading the date. `input`: a field the date is typed into, popping up the
   * calendar as it takes focus.
   */
  declare variant: "trigger" | "input";

  /** Names the trigger, or the field. Without it, the `aria-label` written on the picker. */
  declare label: string | undefined;

  /** Dates (or spans) offered above the calendar, each a button that sets it. */
  declare presets: readonly DatePickerPreset[] | undefined;

  /** The weekday the calendar's rows start on. Default: Sunday. */
  declare firstDayOfWeek: CalendarWeekday;

  /** The calendar offers the month and the year as two choices. */
  declare monthChoice: boolean;

  /** The name the date is submitted under with a form, as `YYYY-MM-DD`; a month as `YYYY-MM`. */
  declare name: string | undefined;

  /** The BCP 47 locale its date and calendar follow. Default: the provider's. */
  declare locale: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the chosen date at first, when the picker holds it itself).
   */
  declare value: Date | null;
}

/** Registers `<wui-date-picker>`; safe to call more than once. */
export function defineDatePicker(): void {
  define("wui-date-picker", WuiDatePickerElement);
  defineCalendar();
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-date-picker": WuiDatePickerElement;
  }
}
