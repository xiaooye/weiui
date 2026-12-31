// Generated from packages/core/src/blueprint/components/slider.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 1279c4a31aff25a7
import {
  announceFormValue,
  cssLength,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  measureElement,
  readDirection,
  type SliderOrientation,
  type SliderSegment,
  type SliderValue,
  type SliderVariant,
  sliderStrings,
} from "@weiui/core";
import { createSliderController } from "@weiui/core/controllers";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import { attr, type Dyn, define, type Family, type Place, w, type X } from "./runtime/element.js";
import { invoke } from "./runtime/expr.js";
import { hidden, sync, WuiFormElement } from "./runtime/form.js";
import { formReset } from "./runtime/hooks.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { discover } from "./runtime/parts.js";
import { locale } from "./runtime/provided.js";
import { el, hide, slot, slotted, text, unslot } from "./runtime/render.js";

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
          w(
            x,
            node,
            x.c.getRootProps?.(),
            [
              "wui-slider",
              (x.p("variant") as unknown) === "line" ? "wui-slider--line" : undefined,
              (x.p("variant") as unknown) === "line" && x.p("mediaTime") !== undefined
                ? "wui-slider--media"
                : undefined,
              (x.p("orientation") as unknown) === "vertical" &&
              !((x.p("variant") as unknown) === "line")
                ? "wui-slider--vertical"
                : undefined,
              (
                { hover: "wui-slider--handle-hover", none: "wui-slider--handle-none" } as Record<
                  string,
                  string
                >
              )[String(x.p("handle") ?? "always")],
            ],
            {
              s: {
                "--wui-slider-line": cssLength(x.p("lineWidth") as never),
                "--wui-slider-dot": cssLength(x.p("handleSize") as never),
              },
            },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "track"],
              q: [
                ["div", "line"],
                ["div", "buffered"],
                ["div", "range"],
                ["div", "range"],
                ["div", "thumb"],
                ["div", "handle"],
                ["div", "thumb"],
                ["div", "handle"],
                ["div", "hint"],
                ["div", "thumb"],
                ["span", "tooltip"],
                ["div", "thumb"],
                ["span", "tooltip"],
              ],
              sl: ["default", "hint"],
            },
            (node: Element) => {
              w(x, node, x.c.getTrackProps?.(), [
                !((x.p("variant") as unknown) === "line") ? "wui-slider__track" : undefined,
                (x.p("variant") as unknown) === "line" ? "wui-slider__lane" : undefined,
              ]);
            },
            (pl: Place) => {
              if ((x.p("variant") as unknown) === "line") {
                el(
                  x,
                  pl,
                  "4",
                  {
                    m: ["div", "line"],
                    q: [
                      ["div", "buffered"],
                      ["div", "range"],
                    ],
                  },
                  (node: Element) => {
                    w(x, node, x.c.getLineProps?.(), ["wui-slider__line"]);
                  },
                  (pl: Place) => {
                    if (x.p("buffered") !== undefined) {
                      el(x, pl, "6", { m: ["div", "buffered"] }, (node: Element) => {
                        w(x, node, x.c.getBufferedProps?.(), ["wui-slider__buffered"]);
                      });
                    } else {
                      hide(x, [["div", "buffered"]]);
                    }
                    el(x, pl, "7", { m: ["div", "range"] }, (node: Element) => {
                      w(x, node, x.c.getRangeProps?.(), ["wui-slider__played"]);
                    });
                  },
                );
                hide(x, [["div", "range"]]);
              } else {
                el(x, pl, "8", { m: ["div", "range"] }, (node: Element) => {
                  w(x, node, x.c.getRangeProps?.(), ["wui-slider__fill"]);
                });
                hide(x, [
                  ["div", "line"],
                  ["div", "buffered"],
                  ["div", "range"],
                ]);
              }
              slot(x, pl, "default", undefined, 1);
              if ((x.p("variant") as unknown) === "line") {
                if (!x.p("readOnly")) {
                  if ((x.c.getValues?.() as unknown as Dyn)?.["0"] !== undefined) {
                    el(x, pl, "13", { m: ["div", "thumb"] }, (node: Element) => {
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
                        ["wui-slider__grip"],
                      );
                    });
                    el(x, pl, "14", { m: ["div", "handle"] }, (node: Element) => {
                      w(x, node, x.c.getHandleProps?.(0), ["wui-slider__handle"]);
                    });
                  } else {
                    hide(x, [
                      ["div", "thumb"],
                      ["div", "handle"],
                    ]);
                  }
                  if ((x.c.getValues?.() as unknown as Dyn)?.["1"] !== undefined) {
                    el(x, pl, "16", { m: ["div", "thumb"] }, (node: Element) => {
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
                        ["wui-slider__grip"],
                      );
                    });
                    el(x, pl, "17", { m: ["div", "handle"] }, (node: Element) => {
                      w(x, node, x.c.getHandleProps?.(1), ["wui-slider__handle"]);
                    });
                  } else {
                    hide(x, [
                      ["div", "thumb"],
                      ["div", "handle"],
                    ]);
                  }
                } else {
                  hide(x, [
                    ["div", "thumb"],
                    ["div", "handle"],
                    ["div", "thumb"],
                    ["div", "handle"],
                  ]);
                }
                if (x.c.isHintShown?.()) {
                  el(
                    x,
                    pl,
                    "19",
                    { m: ["div", "hint"], sl: ["hint"] },
                    (node: Element) => {
                      w(x, node, x.c.getHintProps?.(), ["wui-slider__hint"]);
                    },
                    (pl: Place) => {
                      slot(x, pl, "hint", (pl: Place) => {
                        el(
                          x,
                          pl,
                          "21",
                          { m: ["div"] },
                          (node: Element) => {
                            w(x, node, undefined, ["wui-slider__hint-text"]);
                          },
                          (pl: Place) => {
                            if (x.c.getSegmentLabel?.(x.c.getHintValue?.()) !== undefined) {
                              el(
                                x,
                                pl,
                                "23",
                                { m: ["span"] },
                                (node: Element) => {
                                  w(x, node, undefined, ["wui-slider__hint-name"]);
                                },
                                (pl: Place) => {
                                  text(x, pl, "24", x.c.getSegmentLabel?.(x.c.getHintValue?.()));
                                },
                              );
                            } else {
                            }
                            if (x.p("showTooltip")) {
                              el(x, pl, "26", { m: ["span"] }, undefined, (pl: Place) => {
                                text(x, pl, "27", x.c.formatHint?.(x.c.getHintValue?.()));
                              });
                            } else {
                            }
                          },
                        );
                      });
                    },
                  );
                } else {
                  hide(x, [["div", "hint"]]);
                  unslot(x, ["hint"]);
                }
                hide(x, [
                  ["div", "thumb"],
                  ["span", "tooltip"],
                  ["div", "thumb"],
                  ["span", "tooltip"],
                ]);
              } else {
                if ((x.c.getValues?.() as unknown as Dyn)?.["0"] !== undefined) {
                  el(
                    x,
                    pl,
                    "29",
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
                          "31",
                          { m: ["span", "tooltip"] },
                          (node: Element) => {
                            w(x, node, x.c.getTooltipProps?.(), ["wui-slider__tooltip"]);
                          },
                          (pl: Place) => {
                            text(
                              x,
                              pl,
                              "32",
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
                    "34",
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
                          "36",
                          { m: ["span", "tooltip"] },
                          (node: Element) => {
                            w(x, node, x.c.getTooltipProps?.(), ["wui-slider__tooltip"]);
                          },
                          (pl: Place) => {
                            text(
                              x,
                              pl,
                              "37",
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
                hide(x, [
                  ["div", "thumb"],
                  ["div", "handle"],
                  ["div", "thumb"],
                  ["div", "handle"],
                  ["div", "hint"],
                ]);
                unslot(x, ["hint"]);
              }
            },
          );
          if ((x.p("variant") as unknown) === "line" && x.p("mediaTime") !== undefined) {
            el(
              x,
              pl,
              "39",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-slider__clock"], {
                  a: { "aria-hidden": "true", dir: "ltr" },
                });
              },
              (pl: Place) => {
                text(
                  x,
                  pl,
                  "40",
                  invoke(x.p("mediaTime"), (x.c.getValues?.() as unknown as Dyn)?.["0"] ?? 0),
                );
                el(
                  x,
                  pl,
                  "41",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-slider__duration"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "42", " / ");
                    text(x, pl, "43", invoke(x.p("mediaTime"), x.p("max") ?? 100));
                  },
                );
              },
            );
          } else {
          }
          if (x.p("name") !== undefined) {
            hidden(x, x.c.getHiddenInputProps?.(x.p("name")));
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "46", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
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
            formReset(x, node, "46", () => x.c.syncValue?.(x.p("defaultValue") ?? x.p("min") ?? 0));
          });
        },
      );
    },
    p: {
      id: [2],
      min: [4, 0],
      max: [4, 100],
      step: [4, 1],
      origin: [4],
      defaultValue: [12, undefined, undefined, "value"],
      disabled: [1, false],
      readOnly: [1, false],
      orientation: [2, "horizontal"],
      variant: [2, "track"],
      buffered: [4],
      marks: [24],
      rate: [4],
      trackKey: [6],
      formatValueText: [16],
      formatHint: [16],
      mediaTime: [16],
      lineWidth: [6],
      handleSize: [6],
      label: [2],
      showTooltip: [1, false],
      name: [2],
      form: [2],
      handle: [2, "always"],
    },
    rf: [
      ["element", 0],
      ["formAnchor", ["input", "hiddenInput"]],
    ],
    b: [
      [dispose, "halt"],
      [
        effects,
        [
          {
            f: (x: X) => x.c.getValues?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
          { f: (x: X) => x.c.getPace?.(), run: (x: X) => x.c.glide?.(x.n.o) },
        ],
      ],
      [checks, { c: { label: "Slider", visible: "Slider" } }],
    ],
    sl: {
      default: [
        ["div", "track"],
        ["div", "root", 1],
      ],
      hint: [
        ["div", "hint"],
        ["div", "track"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "track"],
      ["div", "line"],
      ["div", "buffered"],
      ["div", "range"],
      ["div", "range"],
      ["div", "thumb"],
      ["div", "handle"],
      ["div", "thumb"],
      ["div", "handle"],
      ["div", "hint"],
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
          "47",
          { m: ["div", "mark", 1] },
          (node: Element) => {
            w(x, node, x.c.getMarkProps?.(x.p("value")), ["wui-slider__mark"]);
          },
          (pl: Place) => {
            if (slotted(x, "default")) {
              el(
                x,
                pl,
                "49",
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
  k: [
    "buffered",
    "handle",
    "hiddenInput",
    "hint",
    "line",
    "mark",
    "range",
    "root",
    "thumb",
    "tooltip",
    "track",
  ],
  models: { value: [12, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createSliderController({
      id: x.s.id(),
      min: () => x.p("min"),
      max: () => x.p("max"),
      step: () => x.p("step"),
      origin: () => x.p("origin"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      get onValueCommit() {
        return ls(x, "valueCommit") ? (d?: unknown) => x.emit("valueCommit", d) : undefined;
      },
      disabled: () => x.p("disabled"),
      readOnly: () => x.p("readOnly"),
      orientation: () => x.p("orientation"),
      variant: () => x.p("variant"),
      buffered: () => x.p("buffered"),
      marks: () => x.p("marks"),
      rate: () => x.p("rate"),
      trackKey: () => x.p("trackKey"),
      showHint: () => slotted(x, "hint") || x.p("showTooltip"),
      label: () => x.p("label") ?? attr(x, "aria-label"),
      labelledBy: () => attr(x, "aria-labelledby"),
      describedBy: () => attr(x, "aria-describedby"),
      get formatValueText() {
        return x.p("formatValueText");
      },
      get formatHint() {
        return x.p("formatHint");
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

  /**
   * Where the fill of a slider with one thumb begins, for a value that goes both ways: more, or
   * less, than usual.
   */
  declare origin: number | undefined;

  declare disabled: boolean;

  /**
   * The value is only shown: no pointer moves it, and Tab passes it by. A `line` is then a
   * progress bar to assistive technology.
   */
  declare readOnly: boolean;

  declare orientation: SliderOrientation;

  /**
   * `track`: a track with a thumb for each value. `line`: a thin line, always horizontal, that
   * takes only its own height in the layout (where a song is, a volume). It is pressed and
   * dragged in the room around it; an arrow key moves it by 5, or by a tenth of its length where
   * that is less, and a Page key by a tenth.
   */
  declare variant: SliderVariant;

  /** On a line, how far what it plays has arrived: drawn between the line and its value. */
  declare buffered: number | undefined;

  /**
   * Where the segments of a line begin, in any order: it is cut there. The name of the segment
   * under the pointer shows above the line, and a screen reader hears it after the value.
   */
  declare marks: readonly SliderSegment[] | undefined;

  /**
   * How much the value of a line grows each second by itself, so that a player says where it is
   * only as it starts, stops or jumps. While it is given (`0`: it stands still), the line goes on
   * from `value`, or from where a person puts it, and is back at `value` when that, `min` or
   * `max` changes: with a new length, give the place anew. Where it has come to is not reported.
   * For a line of one number.
   */
  declare rate: number | undefined;

  /**
   * What goes along the line, for a line with a `rate`: something else begins at `value`, though
   * that and its length are what they were.
   */
  declare trackKey: string | number | undefined;

  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  declare formatValueText: ((value: number) => string) | undefined;

  /** The words for the value under the pointer over a line. */
  declare formatHint: ((value: number) => string) | undefined;

  /** 在定位容器或 Image 图层底部叠放单值 line 滑块。传入时间格式化函数，指向、拖动或键盘聚焦时显示当前位置和总时长。读屏文字由 formatValueText 指定。 */
  declare mediaTime: ((value: number) => string) | undefined;

  /** How thick a line is: pixels, or a CSS length. Default: 2 pixels, 4 for a finger. */
  declare lineWidth: string | number | undefined;

  /**
   * How large the dot at a line's value is: pixels, or a CSS length. Default: 8 pixels, 12 for a
   * finger.
   */
  declare handleSize: string | number | undefined;

  /**
   * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the
   * `aria-label` written on the slider.
   */
  declare label: string | undefined;

  /**
   * Shows the value above a thumb while it is focused or dragged; on a line, the value under the
   * pointer, above it.
   */
  declare showTooltip: boolean;

  /**
   * The name the values are submitted under with a form, joined with commas: a hidden input
   * carries them.
   */
  declare name: string | undefined;

  /**
   * @remarks The dot at a line's value: `always` there, there on `hover` (and while it is
   * dragged, or has the keyboard's focus), or `none`.
   */
  declare handle: "always" | "hover" | "none";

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
