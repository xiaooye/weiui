// Generated from packages/core/src/blueprint/components/color-picker.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated d3b9388b271250e1
import {
  announceFormValue,
  type ColorPickerController,
  type ColorPickerFormat,
  createColorPickerController,
  fieldValidityProps,
  formFieldInvalid,
  measureElement,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, useId } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const ColorPickerContext =
  /* @__PURE__ */ createContext<BindingOf<ColorPickerController>>("ColorPicker");

/** The classes of ColorPicker's variants, by prop and value. */
const colorPickerVariants = {
  variant: { popover: "", inline: "wui-color-picker--inline" },
} as const;

export const ColorPicker = /* @__PURE__ */ defineComponent({
  name: "WuiColorPicker",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The color at first, when the picker holds it itself. */
    defaultValue: { type: String, default: "#000000" },
    disabled: Boolean,
    /** The picker's accessible name. */
    label: String,
    /** Whether there is an alpha slider: it fades the preview, and its changes report `rgba()`. */
    showAlpha: Boolean,
    /** The opacity at first, 0–1. */
    defaultAlpha: { type: Number, default: 1 },
    /** The owner's output format; as `value`, the picker then only reports what it asks for. */
    format: { type: String as PropType<ColorPickerFormat> },
    onFormatChange: { type: Function as PropType<(format: ColorPickerFormat) => void> },
    /**
     * The swatches' colors, in the order they are shown: the swatch list is then one tab stop
     * (the chosen swatch, else the first) whose arrow keys, Home and End choose another.
     */
    swatches: { type: Array as PropType<readonly string[]> },
    /** Offers the output formats (hex, rgb, hsl, oklch) as a group of radios. */
    showFormatToggle: Boolean,
    /** The name the color is submitted under with a form, as it is output. */
    name: String,
    /** The ID of the form the color is submitted with, when not the one it is in. */
    form: String,
    /** @remarks Whether the picker appears inline or in a popover opened by its trigger. */
    variant: { type: String as PropType<"popover" | "inline">, default: undefined },
  },
  emits: { "update:modelValue": (_value: string) => true },
  setup(supplied, { attrs, emit }) {
    const env = useConfig();
    const fallback = { variant: "popover" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.ColorPicker?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("ColorPicker", props, ["modelValue"]);
    const binding = bindController(
      () =>
        createColorPickerController({
          id: props.id ?? generatedId,
          value: () => props.modelValue,
          defaultValue: props.defaultValue,
          onValueChange: (value) => emit("update:modelValue", value),
          disabled: () => props.disabled,
          label: () => props.label,
          showAlpha: () => props.showAlpha,
          defaultAlpha: props.defaultAlpha,
          format: () => props.format,
          get onFormatChange() {
            return props.onFormatChange;
          },
          measure: measureElement,
          swatches: () => props.swatches,
          locale: () => env().locale,
          strings: () => env().strings?.colorPicker,
        }),
      (controller) => controller.dispose(),
    );
    ColorPickerContext.provide(binding);
    useSync(
      () => binding.read().getOutput(),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            fieldValidityProps(
              controller.getRootProps(),
              field?.read(),
              formFieldInvalid(form?.read(), props.name),
            ),
            attrs,
          ),
          class: ["wui-color-picker", colorPickerVariants.variant[props.variant], attrs.class],
        },
        [
          h("div", {
            ...partProps(controller.getPreviewProps()),
            class: [
              "wui-color-picker__preview",
              props.showAlpha && "wui-color-picker__preview--checker",
            ],
          }),
          h("div", { ...partProps(controller.getAreaProps()), class: "wui-color-picker__sv" }, [
            controller.getHsv()
              ? h("div", {
                  ...partProps(controller.getAreaThumbProps()),
                  class: "wui-color-picker__sv-thumb",
                })
              : null,
          ]),
          h("input", { ...partProps(controller.getHueProps()), class: "wui-color-picker__hue" }),
          props.showAlpha
            ? h("input", {
                ...partProps(controller.getAlphaProps()),
                class: "wui-color-picker__alpha",
              })
            : null,
          props.showFormatToggle
            ? h(
                "div",
                {
                  ...partProps(controller.getFormatGroupProps()),
                  class: "wui-color-picker__format",
                },
                controller.getFormats().map((format) =>
                  h(Fragment, { key: format }, [
                    h(
                      "button",
                      {
                        ...partProps(controller.getFormatProps(format)),
                        class: "wui-color-picker__format-btn",
                      },
                      format?.toUpperCase(),
                    ),
                  ]),
                ),
              )
            : null,
          h("input", {
            ...partProps(
              fieldValidityProps(
                controller.getInputProps(),
                field?.read(),
                formFieldInvalid(form?.read(), props.name),
              ),
            ),
            class: "wui-color-picker__input",
          }),
          h(
            "div",
            { ...partProps(controller.getLiveRegionProps()) },
            binding.state.value.announcement,
          ),
          props.swatches !== undefined && !(props.swatches.length === 0)
            ? h(
                "div",
                {
                  ...partProps(controller.getSwatchGroupProps()),
                  class: "wui-color-picker__swatches",
                },
                props.swatches.map((color) =>
                  h(Fragment, { key: color }, [
                    h("button", {
                      ...partProps(controller.getSwatchProps(color)),
                      class: "wui-color-picker__swatch",
                    }),
                  ]),
                ),
              )
            : null,
          props.name !== undefined
            ? h("input", {
                "data-wui-component": "color-picker",
                "data-part": "hiddenInput",
                type: "hidden",
                name: props.name,
                form: props.form,
                value: controller.getOutput(),
                disabled: props.disabled,
                "aria-hidden": "true",
              })
            : null,
          h("input", {
            "data-wui-component": "color-picker",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getRootProps()?.attributes?.id,
            type: "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            disabled: props.disabled,
            value: controller.getOutput(),
            ref: formAnchor,
          }),
        ],
      );
    };
  },
});
