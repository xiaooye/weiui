// Generated from packages/core/src/blueprint/components/color-picker.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4fd2b19e43f0f863
import {
  announceFormValue,
  type ColorPickerFormat,
  colorPickerStrings,
  fieldValidityProps,
  formFieldInvalid,
  measureElement,
} from "@weiui/core";
import { createColorPickerController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { dispose } from "./runtime/dispose.js";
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
import { empty, method } from "./runtime/expr.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, text } from "./runtime/render.js";

/** The events `<wui-color-picker>` and its parts dispatch. */
export interface WuiColorPickerEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<string>;
}

/** ColorPicker's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "color-picker",
  root: {
    n: "ColorPicker",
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
            fieldValidityProps(
              (x.c.getRootProps?.() ?? {}) as never,
              ctx(x, "wui-field") as never,
              formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
            ),
            [
              "wui-color-picker",
              ({ inline: "wui-color-picker--inline" } as Record<string, string>)[
                String(x.p("variant") ?? "popover")
              ],
            ],
          );
        },
        (pl: Place) => {
          el(x, pl, "2", { m: ["div", "preview"] }, (node: Element) => {
            w(x, node, x.c.getPreviewProps?.(), [
              "wui-color-picker__preview",
              x.p("showAlpha") ? "wui-color-picker__preview--checker" : undefined,
            ]);
          });
          el(
            x,
            pl,
            "3",
            { m: ["div", "area"], q: [["div", "areaThumb"]] },
            (node: Element) => {
              w(x, node, x.c.getAreaProps?.(), ["wui-color-picker__sv"]);
            },
            (pl: Place) => {
              if (x.c.getHsv?.()) {
                el(x, pl, "5", { m: ["div", "areaThumb"] }, (node: Element) => {
                  w(x, node, x.c.getAreaThumbProps?.(), ["wui-color-picker__sv-thumb"]);
                });
              } else {
                hide(x, [["div", "areaThumb"]]);
              }
            },
          );
          el(x, pl, "6", { m: ["input", "slider"] }, (node: Element) => {
            w(x, node, x.c.getHueProps?.(), ["wui-color-picker__hue"]);
          });
          if (x.p("showAlpha")) {
            el(x, pl, "8", { m: ["input", "slider"] }, (node: Element) => {
              w(x, node, x.c.getAlphaProps?.(), ["wui-color-picker__alpha"]);
            });
          } else {
            hide(x, [["input", "slider"]]);
          }
          if (x.p("showFormatToggle")) {
            el(
              x,
              pl,
              "10",
              { m: ["div", "formatGroup"], q: [["button", "format"]] },
              (node: Element) => {
                w(x, node, x.c.getFormatGroupProps?.(), ["wui-color-picker__format"]);
              },
              (pl: Place) => {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["format", v]]));
                    const k1 = JSON.stringify(it(x1, "format"));
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.12`,
                      { m: ["button", "format"] },
                      (node: Element) => {
                        w(x1, node, x1.c.getFormatProps?.(it(x1, "format")), [
                          "wui-color-picker__format-btn",
                        ]);
                      },
                      (pl: Place) => {
                        text(x1, pl, `${k}.${k1}.13`, method(it(x1, "format"), "toUpperCase"));
                      },
                    );
                  }
                };
                each1(x, pl, "11", x.c.getFormats?.());
              },
            );
          } else {
            hide(x, [
              ["div", "formatGroup"],
              ["button", "format"],
            ]);
          }
          el(x, pl, "14", { m: ["input", "input"] }, (node: Element) => {
            w(
              x,
              node,
              fieldValidityProps(
                (x.c.getInputProps?.() ?? {}) as never,
                ctx(x, "wui-field") as never,
                formFieldInvalid(ctx(x, "wui-form") as never, x.p("name") as never) as never,
              ),
              ["wui-color-picker__input"],
            );
          });
          el(
            x,
            pl,
            "15",
            { m: ["div", "liveRegion"] },
            (node: Element) => {
              w(x, node, x.c.getLiveRegionProps?.(), []);
            },
            (pl: Place) => {
              text(x, pl, "16", x.c.getState?.().announcement);
            },
          );
          if (x.p("swatches") !== undefined && !empty(x.p("swatches"))) {
            el(
              x,
              pl,
              "18",
              { m: ["div", "swatchGroup"], q: [["button", "swatch"]] },
              (node: Element) => {
                w(x, node, x.c.getSwatchGroupProps?.(), ["wui-color-picker__swatches"]);
              },
              (pl: Place) => {
                const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["color", v]]));
                    const k2 = JSON.stringify(it(x2, "color"));
                    el(x2, pl, `${k}.${k2}.20`, { m: ["button", "swatch"] }, (node: Element) => {
                      w(x2, node, x2.c.getSwatchProps?.(it(x2, "color")), [
                        "wui-color-picker__swatch",
                      ]);
                    });
                  }
                };
                each2(x, pl, "19", x.p("swatches"));
              },
            );
          } else {
            hide(x, [
              ["div", "swatchGroup"],
              ["button", "swatch"],
            ]);
          }
          if (x.p("name") !== undefined) {
            el(x, pl, "22", { m: ["input", "hiddenInput"] }, (node: Element) => {
              w(x, node, undefined, [], {
                a: {
                  "data-wui-component": "color-picker",
                  "data-part": "hiddenInput",
                  type: "hidden",
                  name: x.p("name"),
                  form: x.p("form"),
                  value: x.c.getOutput?.(),
                  disabled: x.p("disabled"),
                  "aria-hidden": "true",
                },
              });
            });
          } else {
            hide(x, [["input", "hiddenInput"]]);
          }
          el(x, pl, "23", { m: ["input", "hiddenInput"], r: "formAnchor" }, (node: Element) => {
            w(x, node, undefined, [], {
              a: {
                "data-wui-component": "color-picker",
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
                value: x.c.getOutput?.(),
              },
            });
          });
        },
      );
    },
    p: {
      id: [2],
      defaultValue: [2, "#000000", undefined, "value"],
      disabled: [1, false],
      label: [2],
      showAlpha: [1, false],
      defaultAlpha: [4, 1],
      format: [2],
      onFormatChange: [16],
      swatches: [8],
      showFormatToggle: [1, false],
      name: [2],
      form: [2],
      variant: [2, "popover"],
    },
    rf: [["formAnchor", ["input", "hiddenInput"]]],
    b: [
      [dispose, "dispose"],
      [
        effects,
        [
          {
            f: (x: X) => x.c.getOutput?.(),
            run: (x: X) => announceFormValue(x.ref("formAnchor") as never),
          },
        ],
      ],
    ],
  },
  k: [
    "area",
    "areaThumb",
    "format",
    "formatGroup",
    "hiddenInput",
    "input",
    "liveRegion",
    "preview",
    "root",
    "slider",
    "swatch",
    "swatchGroup",
  ],
  models: { value: [2, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createColorPickerController({
      id: x.s.id(),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      disabled: () => x.p("disabled"),
      label: () => x.p("label"),
      showAlpha: () => x.p("showAlpha"),
      defaultAlpha: x.p("defaultAlpha"),
      format: () => x.p("format"),
      get onFormatChange() {
        return x.p("onFormatChange");
      },
      measure: measureElement,
      swatches: () => x.p("swatches"),
      locale: () => locale(x.s.h),
      strings: () => colorPickerStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-color-picker>`: ColorPicker, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiColorPickerElement extends WuiElement<WuiColorPickerEventMap> {
  static override readonly family: Family = family;

  declare disabled: boolean;

  /** The picker's accessible name. */
  declare label: string | undefined;

  /** Whether there is an alpha slider: it fades the preview, and its changes report `rgba()`. */
  declare showAlpha: boolean;

  /** The owner's output format; as `value`, the picker then only reports what it asks for. */
  declare format: ColorPickerFormat | undefined;

  declare onFormatChange: ((format: ColorPickerFormat) => void) | undefined;

  /**
   * The swatches' colors, in the order they are shown: the swatch list is then one tab stop (the
   * chosen swatch, else the first) whose arrow keys, Home and End choose another.
   */
  declare swatches: readonly string[] | undefined;

  /** Offers the output formats (hex, rgb, hsl, oklch) as a group of radios. */
  declare showFormatToggle: boolean;

  /** The name the color is submitted under with a form, as it is output. */
  declare name: string | undefined;

  /** The ID of the form the color is submitted with, when not the one it is in. */
  declare form: string | undefined;

  /** @remarks Whether the picker appears inline or in a popover opened by its trigger. */
  declare variant: "popover" | "inline";

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the color at first, when the picker holds it itself).
   */
  declare value: string;
}

/** Registers `<wui-color-picker>`; safe to call more than once. */
export function defineColorPicker(): void {
  define("wui-color-picker", WuiColorPickerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-color-picker": WuiColorPickerElement;
  }
}
