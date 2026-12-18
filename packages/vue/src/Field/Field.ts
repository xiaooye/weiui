// Generated from packages/core/src/blueprint/components/field.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated da8e3832f9b2ebd1
import {
  createFieldController,
  type FieldController,
  fieldStrings,
  formStrings,
  messageOf,
  type StandardSchemaV1,
} from "@weiui/core";
import {
  defineComponent,
  h,
  type PropType,
  type SlotsType,
  shallowRef,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { holds } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FormContext } from "../Form/Form";

export const FieldContext = /* @__PURE__ */ createContext<BindingOf<FieldController>>("Field");

export const Field = /* @__PURE__ */ defineComponent({
  name: "WuiField",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /** The error message. A field with one is invalid, and shows it. */
    error: String,
    /** `true`, or a message: the field reports success. An error takes its place. */
    success: { type: [Boolean, String] as PropType<boolean | string> },
    /** A check is pending. */
    validating: Boolean,
    required: Boolean,
    /** Disables the field's control. */
    disabled: Boolean,
    /** The `name` of the field's control: what its form's values and errors are keyed by. */
    name: String,
    /**
     * What the field's value must be: a Standard Schema (Zod, Valibot, ArkType …). In a form, it
     * is checked with the form; a lone field checks it itself, first as focus leaves the control,
     * then as it changes once it shows an error. An `error` given directly still wins.
     */
    validate: { type: Object as PropType<StandardSchemaV1> },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const form = FormContext.optional();
    const hasFieldDescription = shallowRef(false);
    const hasFieldLabel = shallowRef(false);
    const binding = bindController(() =>
      createFieldController({
        id: () => props.id ?? generatedId,
        error: () => props.error,
        success: () => props.success,
        validating: () => props.validating,
        required: () => props.required,
        disabled: () => props.disabled,
        hasDescription: () => hasFieldDescription.value,
        labelled: () => hasFieldLabel.value,
        form: () => form?.read(),
        name: () => props.name,
        validate: () => props.validate,
        strings: () => stringsOf(env, "form", formStrings),
        locale: () => env().locale,
      }),
    );
    FieldContext.provide(binding);
    useSync(
      () => props.name,
      () => binding.read().connect(),
    );
    return () => {
      const controller = binding.read();
      const children = slots.default?.();
      hasFieldDescription.value = holds(children, FieldDescription);
      hasFieldLabel.value = holds(children, FieldLabel);
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-field", attrs.class] },
        [
          children,
          controller.getStatus()?.hasError
            ? h(
                "p",
                { ...partProps(controller.getErrorProps()), class: "wui-field__error" },
                controller.getStatus()?.error,
              )
            : null,
          !controller.getStatus()?.hasError && controller.getStatus()?.hasSuccessMessage
            ? h(
                "p",
                { ...partProps(controller.getSuccessProps()), class: "wui-field__success" },
                messageOf(props.success),
              )
            : null,
          controller.getStatus()?.validating
            ? h(
                "p",
                { ...partProps(controller.getValidatingProps()), class: "wui-field__validating" },
                stringsOf(env, "field", fieldStrings).validating,
              )
            : null,
        ],
      );
    };
  },
});

export const FieldLabel = /* @__PURE__ */ defineComponent({
  name: "WuiFieldLabel",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = FieldContext.use("FieldLabel");
    return () => {
      const controller = root.read();
      return h(
        "label",
        { ...partProps(controller.getLabelProps(), attrs), class: ["wui-label", attrs.class] },
        [
          slots.default?.(),
          controller.getStatus()?.required
            ? h(
                "span",
                { ...partProps(controller.getRequiredMarkProps()), class: "wui-label__required" },
                "*",
              )
            : null,
        ],
      );
    };
  },
});

export const FieldDescription = /* @__PURE__ */ defineComponent({
  name: "WuiFieldDescription",
  inheritAttrs: false,
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = FieldContext.use("FieldDescription");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild ? asChild(slots.default?.(), ownProps) : h("p", ownProps, slots.default?.()))(
        {
          ...partProps(controller.getDescriptionProps(), attrs),
          class: ["wui-field__description", attrs.class],
        },
      );
    };
  },
});

/**
 * Wires its single child, a control of any kind, to the field: its ID, what describes it, its
 * validity, disabled and required state. What the child says of itself stands.
 */
export const FieldControl = /* @__PURE__ */ defineComponent({
  name: "WuiFieldControl",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const root = FieldContext.use("FieldControl");
    return () => {
      const controller = root.read();
      return h(
        "div",
        { ...partProps(controller.getControlWrapperProps(), attrs), class: [attrs.class] },
        [asChild(slots.default?.(), { ...partProps(controller.getControlProps()) })],
      );
    };
  },
});
