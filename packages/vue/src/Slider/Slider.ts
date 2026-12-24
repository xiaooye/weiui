// Generated from packages/core/src/blueprint/components/slider.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 4278fc22de82d312
import {
  announceFormValue,
  createSliderController,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  measureElement,
  readDirection,
  type SliderController,
  type SliderOrientation,
  type SliderValue,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useFormReset, useSync } from "../binding/page";
import { partProps, useListens, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const SliderContext =
  /* @__PURE__ */ createContext<BindingOf<SliderController<SliderValue>>>("Slider");

export const Slider = /* @__PURE__ */ defineComponent({
  name: "WuiSlider",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The lowest value. */
    min: { type: Number, default: 0 },
    /** The highest value. */
    max: { type: Number, default: 100 },
    /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. */
    step: { type: Number, default: 1 },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: [Array, Number] as PropType<SliderValue> },
    /**
     * The value at first, when the slider holds it itself: a number for one thumb, a list for one
     * thumb per value. Its shape is the shape `onValueChange` reports in.
     */
    defaultValue: { type: [Array, Number] as PropType<SliderValue> },
    disabled: Boolean,
    orientation: { type: String as PropType<SliderOrientation>, default: "horizontal" },
    /**
     * The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone.
     */
    formatValueText: { type: Function as PropType<(value: number) => string> },
    /**
     * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it,
     * the `aria-label` written on the slider.
     */
    label: String,
    /** Shows the value above a thumb while it is focused or dragged. */
    showTooltip: Boolean,
    /**
     * The name the values are submitted under with a form, joined with commas: a hidden input
     * carries them.
     */
    name: String,
    /** The ID of the form the values are submitted with, when not the one it sits in. */
    form: String,
  },
  emits: {
    "update:modelValue": (_value: SliderValue) => true,
    valueCommit: (_value: SliderValue) => true,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const listens = useListens();
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("Slider", props, ["modelValue"]);
    const binding = bindController(() =>
      createSliderController({
        id: props.id ?? generatedId,
        min: () => props.min,
        max: () => props.max,
        step: () => props.step,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) =>
          emit("update:modelValue", Array.isArray(value) ? [...value] : value),
        onValueCommit: listens("valueCommit")
          ? (value: SliderValue) => emit("valueCommit", value)
          : undefined,
        disabled: () => props.disabled,
        orientation: () => props.orientation,
        label: () => props.label ?? (attrs["aria-label"] as string | undefined),
        labelledBy: () => attrs["aria-labelledby"] as string | undefined,
        describedBy: () => attrs["aria-describedby"] as string | undefined,
        get formatValueText() {
          return props.formatValueText;
        },
        measure: measureElement,
        direction: readDirection,
        locale: () => env().locale,
        strings: () => env().strings?.slider,
      }),
    );
    SliderContext.provide(binding);
    useFormReset(
      () => formAnchor.value,
      () => binding.read().syncValue(props.defaultValue ?? props.min ?? 0),
    );
    useSync(
      () => binding.read().getValues(),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          ...diagnosed({ label: "Slider", visible: "Slider" }),
          class: [
            "wui-slider",
            props.orientation === "vertical" && "wui-slider--vertical",
            attrs.class,
          ],
        },
        [
          h("div", { ...partProps(controller.getTrackProps()), class: "wui-slider__track" }, [
            h("div", { ...partProps(controller.getRangeProps()), class: "wui-slider__fill" }),
            slots.default?.(),
            controller.getValues()?.[0] !== undefined
              ? h(
                  "div",
                  {
                    ...partProps(
                      fieldValidityProps(
                        controller.getThumbProps(0),
                        field?.read(),
                        formFieldInvalid(form?.read(), props.name),
                      ),
                    ),
                    class: "wui-slider__thumb",
                  },
                  [
                    props.showTooltip && controller.isThumbActive(0)
                      ? h(
                          "span",
                          {
                            ...partProps(controller.getTooltipProps()),
                            class: "wui-slider__tooltip",
                          },
                          controller.formatValue(controller.getValues()?.[0] ?? 0),
                        )
                      : null,
                  ],
                )
              : null,
            controller.getValues()?.[1] !== undefined
              ? h(
                  "div",
                  {
                    ...partProps(
                      fieldValidityProps(
                        controller.getThumbProps(1),
                        field?.read(),
                        formFieldInvalid(form?.read(), props.name),
                      ),
                    ),
                    class: "wui-slider__thumb",
                  },
                  [
                    props.showTooltip && controller.isThumbActive(1)
                      ? h(
                          "span",
                          {
                            ...partProps(controller.getTooltipProps()),
                            class: "wui-slider__tooltip",
                          },
                          controller.formatValue(controller.getValues()?.[1] ?? 0),
                        )
                      : null,
                  ],
                )
              : null,
          ]),
          props.name !== undefined
            ? h("input", {
                ...partProps(controller.getHiddenInputProps(props.name), {
                  form: props.form,
                  disabled: props.disabled,
                }),
              })
            : null,
          h("input", {
            "data-wui-component": "slider",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getRootProps()?.attributes?.id,
            type: "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            disabled: props.disabled,
            value: formValueText(controller.getValues()),
            ref: formAnchor,
          }),
        ],
      );
    };
  },
});

/** A mark on the track at `value`; its content, if any, is its label. */
export const SliderMark = /* @__PURE__ */ defineComponent({
  name: "WuiSliderMark",
  inheritAttrs: false,
  props: {
    /** Where on the track it stands. */
    value: { type: Number, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = SliderContext.use("SliderMark");
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getMarkProps(props.value), attrs),
          class: ["wui-slider__mark", attrs.class],
        },
        [
          slots.default !== undefined
            ? h("span", { class: "wui-slider__mark-label" }, slots.default?.())
            : null,
        ],
      );
    };
  },
});
