// Generated from packages/core/src/blueprint/components/input-otp.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 6a7a061b09fe8cbd
import {
  announceFormValue,
  createInputOTPController,
  fieldValidityProps,
  formFieldInvalid,
  type InputOTPController,
  type OtpPattern,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, ref, useId } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { useFormReset, useSync } from "../binding/page";
import { partProps, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const InputOTPContext =
  /* @__PURE__ */ createContext<BindingOf<InputOTPController>>("InputOTP");

export const InputOTP = /* @__PURE__ */ defineComponent({
  name: "WuiInputOTP",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** How many slots there are. */
    length: { type: Number, default: 6 },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    pattern: { type: [Object, String] as PropType<OtpPattern> },
    /** Sizes of the visual groups the slots fall into, as `[3, 3]`. */
    groups: { type: Array as PropType<readonly number[]> },
    disabled: Boolean,
    /** Called with the whole value when an entry fills every slot. */
    onComplete: { type: Function as PropType<(value: string) => void> },
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** The ID of the form the value is submitted with, when not the one it is in. */
    form: String,
  },
  emits: { "update:modelValue": (_value: string) => true },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("InputOTP", props, ["modelValue"]);
    const binding = bindController(() =>
      createInputOTPController({
        id: props.id ?? generatedId,
        length: () => props.length,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        pattern: () => props.pattern,
        groups: () => props.groups,
        disabled: () => props.disabled,
        get onComplete() {
          return props.onComplete;
        },
        label: () => attrs["aria-label"] as string | undefined,
        field: () => field?.read(),
        locale: () => env().locale,
        strings: () => env().strings?.inputOTP,
      }),
    );
    InputOTPContext.provide(binding);
    useFormReset(
      () => formAnchor.value,
      () => binding.read().reset(),
    );
    useSync(
      () =>
        binding.read().getValue()?.length < binding.read().getLength()
          ? ""
          : binding.read().getValue(),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), without(attrs, ["aria-label"])),
          class: ["wui-input-otp", attrs.class],
        },
        [
          Array.from({ length: controller.getLength() }, (_, at) => at + 1).map((position) =>
            h(Fragment, { key: position }, [
              h("input", {
                ...partProps(
                  fieldValidityProps(
                    controller.getSlotProps(position - 1),
                    field?.read(),
                    formFieldInvalid(form?.read(), props.name),
                  ),
                ),
                class: "wui-input-otp__slot",
              }),
              controller.hasSeparatorAfter(position - 1)
                ? h(
                    "span",
                    {
                      ...partProps(controller.getSeparatorProps()),
                      class: "wui-input-otp__separator",
                    },
                    "-",
                  )
                : null,
            ]),
          ),
          props.name !== undefined
            ? h("input", {
                "data-wui-component": "input-otp",
                "data-part": "hiddenInput",
                type: "hidden",
                name: props.name,
                form: props.form,
                value:
                  controller.getValue()?.length < controller.getLength()
                    ? ""
                    : controller.getValue(),
                disabled: props.disabled,
              })
            : null,
          h("input", {
            "data-wui-component": "input-otp",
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
              controller.getValue()?.length < controller.getLength() ? "" : controller.getValue(),
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});
