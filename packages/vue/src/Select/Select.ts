// Generated from packages/core/src/blueprint/components/select.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 0b747f1ee71d63d0
import {
  announceFormValue,
  createSelectController,
  fieldValidityProps,
  formFieldInvalid,
  labelOf,
  type SelectController,
} from "@weiui/core";
import { defineComponent, h, type Ref, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { useFormReset, useOutsidePress, useOverlayLayer, useSync } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild, declaredItems } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const SelectContext = createContext<
  BindingOf<SelectController> & {
    readonly trigger: Ref<HTMLElement | null>;
    readonly name: () => string | undefined;
    readonly disabled: () => boolean | undefined;
  }
>("Select");

export const Select = defineComponent({
  name: "WuiSelect",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: String,
    /** The value at first, while it holds its own state. */
    defaultValue: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** Whether the arrow keys wrap from the last item to the first and back. */
    loop: { type: Boolean, default: true },
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    /** The ID of the form the value is submitted with, when not the one it is in. */
    form: String,
    disabled: Boolean,
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:open": (_value: boolean) => true,
  },
  slots: Object as SlotsType<{ default?: (scope: { value: string; open: boolean }) => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const trigger = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    const binding = bindController(() =>
      createSelectController({
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        open: () => props.open,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        loop: () => props.loop,
      }),
    );
    SelectContext.provide({
      ...binding,
      trigger,
      name: () => props.name,
      disabled: () => props.disabled,
    });
    useFormReset(
      () => formAnchor.value,
      () => binding.read().syncValue(props.defaultValue ?? ""),
    );
    useSync(
      () => props.modelValue ?? binding.state.value.value ?? "",
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      const children = slots.default?.({
        value: props.modelValue ?? binding.state.value.value,
        open: controller.isOpen(),
      });
      controller.syncItems(declaredItems(children, SelectItem));
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-select", attrs.class] },
        [
          children,
          props.name !== undefined
            ? h("input", {
                ...partProps(
                  controller.getHiddenInputProps(props.name, props.required, props.disabled),
                  { form: props.form },
                ),
              })
            : null,
          h("input", {
            "data-wui-component": "select",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getTriggerProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: props.modelValue ?? binding.state.value.value ?? "",
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
        ],
      );
    };
  },
});

export const SelectTrigger = defineComponent({
  name: "WuiSelectTrigger",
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
    const root = SelectContext.use("SelectTrigger");
    const field = FieldContext.optional();
    const form = FormContext.optional();
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(
              fieldValidityProps(
                controller.getTriggerProps(),
                field?.read(),
                formFieldInvalid(form?.read(), root.name()),
              ),
              { disabled: root.disabled(), ...attrs },
            ),
            ref: root.trigger,
            class: ["wui-select__trigger", attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(
                fieldValidityProps(
                  controller.getTriggerProps(),
                  field?.read(),
                  formFieldInvalid(form?.read(), root.name()),
                ),
                { disabled: root.disabled(), ...attrs },
              ),
              ref: root.trigger,
              class: ["wui-select__trigger", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

/** What the trigger reads: the chosen option's label, or the placeholder. */
export const SelectValue = defineComponent({
  name: "WuiSelectValue",
  inheritAttrs: false,
  props: {
    /** What the trigger reads while nothing is chosen. Default: the strings table's. */
    placeholder: String,
  },
  setup(props, { attrs }) {
    const env = useWeiUI();
    const root = SelectContext.use("SelectValue");
    return () => {
      const controller = root.read();
      return h(
        "span",
        {
          ...attrs,
          class: [
            "wui-select__value",
            !controller.getSelectedItem()?.label && "wui-select__value--placeholder",
            attrs.class,
          ],
        },
        controller.getSelectedItem()?.label ||
          (props.placeholder ?? env.strings("select")?.placeholder),
      );
    };
  },
});

export const SelectContent = defineComponent({
  name: "WuiSelectContent",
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
    const root = SelectContext.use("SelectContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value, root.trigger.value],
      root.controller,
      () => root.read().isOpen(),
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => content.value,
      () => ({ anchor: root.trigger.value, offset: 4, matchWidth: true }),
    );
    return () => {
      const controller = root.read();
      if (!controller.isOpen()) return null;
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(
              controller.getContentProps(labelOf(root.trigger.value)),
              withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
            ),
            ref: content,
            class: ["wui-select__content", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(
                controller.getContentProps(labelOf(root.trigger.value)),
                withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
              ),
              ref: content,
              class: ["wui-select__content", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const SelectItem = defineComponent({
  name: "WuiSelectItem",
  inheritAttrs: false,
  props: {
    /** The option's value. */
    value: { type: String, required: true },
    /** Out of reach: the arrows pass over it, and a click chooses nothing. */
    disabled: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = SelectContext.use("SelectItem");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getItemProps(controller.indexOf(props.value)), attrs),
            class: ["wui-select__item", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(controller.getItemProps(controller.indexOf(props.value)), attrs),
              class: ["wui-select__item", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});
