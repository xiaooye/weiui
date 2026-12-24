// Generated from packages/core/src/blueprint/components/slider.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated dffdb0b5bea292be
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  measureElement,
  readDirection,
  type SliderOrientation,
  type SliderValue,
  sliderStrings,
} from "@weiui/core";
import { createSliderController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import { attr, type Dyn, define, type Family, type Place, w, type X } from "./runtime/element.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { formReset } from "./runtime/hooks.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, hide, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-slider>` and its parts dispatch. */
export interface WuiSliderEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<SliderValue>;
  /**
   * Slider's `valueCommit`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  valueCommit: CustomEvent<unknown>;
}

/** Slider's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "slider",
  root: {
    n: "Slider",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-slider",
            (x.p("orientation") as unknown) === "vertical" ? "wui-slider--vertical" : undefined,
          ]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "track"],
              q: [
                ["div", "range"],
                ["div", "thumb"],
                ["span", "tooltip"],
                ["div", "thumb"],
                ["span", "tooltip"],
              ],
              sl: ["default"],
            },
            (node: Element) => {
              w(x, node, x.c.getTrackProps?.(), ["wui-slider__track"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["div", "range"] }, (node: Element) => {
                w(x, node, x.c.getRangeProps?.(), ["wui-slider__fill"]);
              });
              slot(x, pl, "default", undefined, 1);
              if ((x.c.getValues?.() as unknown as Dyn)?.["0"] !== undefined) {
                el(
                  x,
                  pl,
                  "6",
                  { m: ["div", "thumb"], q: [["span", "tooltip"]] },
                  (node: Element) => {
                    w(
                      x,
                      node,
                      fieldValidityProps(
                        (x.c.getThumbProps?.(0) ?? {}) as never,
                        ctx(x, "wui-field") as never,
                        formFieldInvalid(
                          ctx(x, "wui-form") as never,
                          x.p("name") as never,
                        ) as never,
                      ),
                      ["wui-slider__thumb"],
                    );
                  },
                  (pl: Place) => {
                    if (x.p("showTooltip") && x.c.isThumbActive?.(0)) {
                      el(
                        x,
                        pl,
                        "8",
                        { m: ["span", "tooltip"] },
                        (node: Element) => {
                          w(x, node, x.c.getTooltipProps?.(), ["wui-slider__tooltip"]);
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "9",
                            x.c.formatValue?.((x.c.getValues?.() as unknown as Dyn)?.["0"] ?? 0),
                          );
                        },
                      );
                    } else {
                      hide(x, [["span", "tooltip"]]);
                    }
                  },
                );
              } else {
                hide(x, [
                  ["div", "thumb"],
                  ["span", "tooltip"],
                ]);
              }
              if ((x.c.getValues?.() as unknown as Dyn)?.["1"] !== undefined) {
                el(
                  x,
                  pl,
                  "11",
                  { m: ["div", "thumb"], q: [["span", "tooltip"]] },
                  (node: Element) => {
                    w(
                      x,
                      node,
                      fieldValidityProps(
                        (x.c.getThumbProps?.(1) ?? {}) as never,
                        ctx(x, "wui-field") as never,
                        formFieldInvalid(
                          ctx(x, "wui-form") as never,
                          x.p("name") as never,
                        ) as never,
                      ),
                      ["wui-slider__thumb"],
                    );
                  },
                  (pl: Place) => {
                    if (x.p("showTooltip") && x.c.isThumbActive?.(1)) {
                      el(
                        x,
                        pl,
                        "13",
                        { m: ["span", "tooltip"] },
                        (node: Element) => {
                          w(x, node, x.c.getTooltipProps?.(), ["wui-slider__tooltip"]);
                        },
                        (pl: Place) => {
                          text(
                            x,
                            pl,
                            "14",
                            x.c.formatValue?.((x.c.getValues?.() as unknown as Dyn)?.["1"] ?? 0),
                          );
                        },
                      );
                    } else {
                      hide(x, [["span", "tooltip"]]);
                    }
                  },
                );
              } else {
                hide(x, [
                  ["div", "thumb"],
                  ["span", "tooltip"],
                ]);
              }
            },
          );
          if (x.p("name") !== undefined) {
            hidden(x, x.c.getHiddenInputProps?.(x.p("name")));
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "17", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [], {
              a: {
                "data-wui-component": "slider",
                "data-part": "hiddenInput",
                "data-wui-name": x.p("name"),
                "data-wui-control": (
                  (x.c.getRootProps?.() as unknown as Dyn)?.attributes as unknown as Dyn
                )?.id,
                type: "hidden",
                form: x.p("form"),
                tabindex: "-1",
                "aria-hidden": "true",
                autocomplete: "off",
                disabled: x.p("disabled"),
                value: formValueText(x.c.getValues?.() as never),
              },
            });
            formReset(x, node, "17", () => x.c.syncValue?.(x.p("defaultValue") ?? x.p("min") ?? 0));
          });
        },
      );
    },
    p: {
      id: [2],
      min: [4, 0],
      max: [4, 100],
      step: [4, 1],
      defaultValue: [12, undefined, undefined, "value"],
      disabled: [1, false],
      orientation: [2, "horizontal"],
      formatValueText: [16],
      label: [2],
      showTooltip: [1, false],
      name: [2],
      form: [2],
    },
    rf: [["formAnchor", ["input", "hiddenInput"]]],
    b: [
      [
        effects,
        [
          {
            f: (x: X) => x.c.getValues?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
      [checks, { c: { label: "Slider", visible: "Slider" } }],
    ],
    sl: {
      default: [
        ["div", "track"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "track"],
      ["div", "range"],
      ["div", "thumb"],
      ["span", "tooltip"],
      ["div", "thumb"],
      ["span", "tooltip"],
      ["input", "hiddenInput"],
      ["input", "hiddenInput"],
    ],
  },
  parts: {
    mark: {
      n: "SliderMark",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "18",
          { m: ["div", "mark", 1] },
          (node: Element) => {
            w(x, node, x.c.getMarkProps?.(x.p("value")), ["wui-slider__mark"]);
          },
          (pl: Place) => {
            if (slotted(x, "default")) {
              el(
                x,
                pl,
                "20",
                { m: ["span"], sl: ["default"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-slider__mark-label"]);
                },
                (pl: Place) => {
                  slot(x, pl, "default", undefined, 1);
                },
              );
            } else {
            }
          },
        );
      },
      p: { value: [4] },
      sl: { default: [["div", "mark", 1]] },
    },
  },
  k: ["hiddenInput", "mark", "range", "root", "thumb", "tooltip", "track"],
  models: { value: [12, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createSliderController({
      id: x.s.id(),
      min: () => x.p("min"),
      max: () => x.p("max"),
      step: () => x.p("step"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      get onValueCommit() {
        return ls(x, "valueCommit") ? (d?: unknown) => x.emit("valueCommit", d) : undefined;
      },
      disabled: () => x.p("disabled"),
      orientation: () => x.p("orientation"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      labelledBy: () => attr(x, "aria-labelledby"),
      describedBy: () => attr(x, "aria-describedby"),
      get formatValueText() {
        return x.p("formatValueText");
      },
      measure: measureElement,
      direction: readDirection,
      locale: () => locale(x.s.h),
      strings: () => sliderStrings,
    } as never),
  pd: discover,
  cb: binding,
  post: sync,
  h: hear,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-slider>`: Slider, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiSliderElement extends WuiFormElement<WuiSliderEventMap> {
  static override readonly family: Family = family;

  /** The lowest value. */
  declare min: number;

  /** The highest value. */
  declare max: number;

  /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. */
  declare step: number;

  declare disabled: boolean;

  declare orientation: SliderOrientation;

  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  declare formatValueText: ((value: number) => string) | undefined;

  /**
   * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the
   * `aria-label` written on the slider.
   */
  declare label: string | undefined;

  /** Shows the value above a thumb while it is focused or dragged. */
  declare showTooltip: boolean;

  /**
   * The name the values are submitted under with a form, joined with commas: a hidden input
   * carries them.
   */
  declare name: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the value at first, when the slider holds it itself: a number for one thumb, a list
   * for one thumb per value. Its shape is the shape `onValueChange` reports in).
   */
  declare value: SliderValue;
}

/** Registers `<wui-slider>`; safe to call more than once. */
export function defineSlider(): void {
  define("wui-slider", WuiSliderElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-slider": WuiSliderElement;
  }
}
