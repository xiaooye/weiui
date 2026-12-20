// Generated from packages/core/src/blueprint/components/input-number.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 5627bf69a35cf5f4
import {
  announceFormValue,
  createInputNumberController,
  fieldValidityProps,
  formFieldInvalid,
  type InputNumberController,
} from "@weiui/core";
import { defineComponent, h, type PropType, ref, type SlotsType, useId, type VNode } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { useDomProperties, useFormReset, useSync } from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const InputNumberContext =
  /* @__PURE__ */ createContext<BindingOf<InputNumberController>>("InputNumber");

export const InputNumber = /* @__PURE__ */ defineComponent({
  name: "WuiInputNumber",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** No bound below while it gives none. */
    min: Number,
    /** No bound above while it gives none. */
    max: Number,
    /** How far the arrow keys and the triggers move the number. */
    step: { type: Number, default: 1 },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: Number,
    /** The number at first, when the control holds it itself. */
    defaultValue: { type: Number, default: 0 },
    disabled: Boolean,
    /** How the number is formatted: `Intl.NumberFormat`'s options. None shows the plain number. */
    formatOptions: { type: Object as PropType<Intl.NumberFormatOptions> },
    /**
     * The words for a number, for `aria-valuetext`; none uses the formatted number, if formatted.
     */
    formatValueText: { type: Function as PropType<(value: number) => string> },
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** The ID of the form the value is submitted with, when not the one it is in. */
    form: String,
    /** The locale it writes numbers in (BCP 47). Default: its provider's. */
    locale: String,
  },
  emits: { "update:modelValue": (_value: number) => true },
  slots: Object as SlotsType<{ prefix?: () => VNode[]; suffix?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const input = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("InputNumber", props, ["modelValue"]);
    const binding = bindController(() =>
      createInputNumberController({
        id: props.id ?? generatedId,
        min: () => props.min,
        max: () => props.max,
        step: () => props.step,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        disabled: () => props.disabled,
        formatOptions: () => props.formatOptions,
        get formatValueText() {
          return props.formatValueText;
        },
        label: () =>
          (attrs["aria-label"] as string | undefined) ?? (field?.read() ? null : undefined),
        labelledBy: () => attrs["aria-labelledby"] as string | undefined,
        describedBy: () => attrs["aria-describedby"] as string | undefined,
        inputId: () => field?.read()?.getIds()?.control,
        locale: () => props.locale ?? env().locale,
        strings: () => env().strings?.inputNumber,
      }),
    );
    InputNumberContext.provide(binding);
    useDomProperties(
      () => input.value,
      () => ({ defaultValue: binding.read().format(props.defaultValue ?? 0) }),
    );
    useFormReset(
      () => input.value,
      () => binding.read().reset(),
    );
    useSync(
      () => (binding.read().getValue() === undefined ? undefined : `${binding.read().getValue()}`),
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
          ...diagnosed({ label: "InputNumber", visible: "InputNumber" }),
          class: ["wui-input-number", attrs.class],
        },
        [
          h(
            "button",
            { ...partProps(controller.getDecrementTriggerProps()), class: "wui-input-number__btn" },
            "−",
          ),
          slots.prefix !== undefined
            ? h("span", { class: "wui-input-number__affix" }, slots.prefix?.())
            : null,
          h("input", {
            ...partProps(
              fieldValidityProps(
                controller.getInputProps(),
                field?.read(),
                formFieldInvalid(form?.read(), props.name),
              ),
              withListener({}, "onInput", (event: Event) => {
                if (event.defaultPrevented) return;
                controller.input((event.currentTarget as HTMLInputElement).value);
              }),
            ),
            ref: input,
            class: "wui-input-number__input",
          }),
          slots.suffix !== undefined
            ? h("span", { class: "wui-input-number__affix" }, slots.suffix?.())
            : null,
          h(
            "button",
            { ...partProps(controller.getIncrementTriggerProps()), class: "wui-input-number__btn" },
            "+",
          ),
          props.name !== undefined
            ? h("input", {
                "data-wui-component": "input-number",
                "data-part": "hiddenInput",
                type: "hidden",
                name: props.name,
                form: props.form,
                value: controller.getValue() === undefined ? undefined : `${controller.getValue()}`,
                disabled: props.disabled,
              })
            : null,
          h("input", {
            "data-wui-component": "input-number",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getInputProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: controller.getValue() === undefined ? undefined : `${controller.getValue()}`,
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});
