// Generated from packages/core/src/blueprint/components/rating.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 244ed2feebf3b659
import {
  announceFormValue,
  createRatingController,
  fieldValidityProps,
  formFieldInvalid,
  measureElement,
  type RatingController,
  type RatingItemState,
  readDirection,
} from "@weiui/core";
import { defineComponent, Fragment, h, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { useFormReset, useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const RatingContext = /* @__PURE__ */ createContext<BindingOf<RatingController>>("Rating");

export const Rating = /* @__PURE__ */ defineComponent({
  name: "WuiRating",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** How many stars. */
    max: { type: Number, default: 5 },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: Number,
    /** The rating at first, when the control holds it itself. */
    defaultValue: { type: Number, default: 0 },
    disabled: Boolean,
    /** Shown, and not to be changed. */
    readOnly: Boolean,
    /** Half stars: a press on a star's first half, and each arrow key, count half a star. */
    allowHalf: Boolean,
    /** Picking the current rating again clears it to 0. */
    allowClear: Boolean,
    label: String,
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** The ID of the form the value is submitted with, when not the one it is in. */
    form: String,
  },
  emits: { "update:modelValue": (_value: number) => true },
  slots: Object as SlotsType<{
    icon?: (scope: {
      star: NonNullable<readonly number[]> extends readonly (infer Each)[] ? Each : unknown;
      filled: NonNullable<RatingItemState> extends infer Each
        ? Each extends unknown
          ? "filled" extends keyof Each
            ? Each["filled"]
            : undefined
          : never
        : never;
      half: NonNullable<RatingItemState> extends infer Each
        ? Each extends unknown
          ? "half" extends keyof Each
            ? Each["half"]
            : undefined
          : never
        : never;
      hovered: NonNullable<RatingItemState> extends infer Each
        ? Each extends unknown
          ? "hovered" extends keyof Each
            ? Each["hovered"]
            : undefined
          : never
        : never;
    }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("Rating", props, ["modelValue"]);
    const binding = bindController(() =>
      createRatingController({
        id: props.id ?? generatedId,
        max: () => props.max,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        disabled: () => props.disabled,
        readOnly: () => props.readOnly,
        allowHalf: () => props.allowHalf,
        allowClear: () => props.allowClear,
        label: () => props.label,
        measure: measureElement,
        direction: readDirection,
        locale: () => env().locale,
        strings: () => env().strings?.rating,
      }),
    );
    RatingContext.provide(binding);
    useFormReset(
      () => formAnchor.value,
      () => binding.read().syncValue(props.defaultValue ?? 0),
    );
    useSync(
      () => binding.read().getValue(),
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
          class: ["wui-rating", attrs.class],
        },
        [
          controller.getItems().map((star) =>
            h(Fragment, { key: star }, [
              h(
                "button",
                { ...partProps(controller.getItemProps(star)), class: "wui-rating__star" },
                slots.icon?.({
                  star: star,
                  filled: controller.getItemState(star)?.filled,
                  half: controller.getItemState(star)?.half,
                  hovered: controller.getItemState(star)?.hovered,
                }) ??
                  (controller.getItemState(star)?.filled ||
                  controller.getItemState(star)?.half ||
                  controller.getItemState(star)?.hovered
                    ? "★"
                    : "☆"),
              ),
            ]),
          ),
          props.name !== undefined
            ? h("input", {
                "data-wui-component": "rating",
                "data-part": "hiddenInput",
                type: "hidden",
                name: props.name,
                form: props.form,
                value: controller.getValue() === undefined ? undefined : `${controller.getValue()}`,
                disabled: props.disabled,
              })
            : null,
          h("input", {
            "data-wui-component": "rating",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getRootProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value:
              controller.getValue() === 0
                ? ""
                : controller.getValue() === undefined
                  ? undefined
                  : `${controller.getValue()}`,
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});
