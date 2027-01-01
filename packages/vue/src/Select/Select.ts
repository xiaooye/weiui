// Generated from packages/core/src/blueprint/components/select.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e985b9f2b50b074a
import {
  announceFormValue,
  createSelectController,
  fieldValidityProps,
  formFieldInvalid,
  labelOf,
  type SelectController,
  selectStrings,
  showOverlay,
} from "@weiui/core";
import {
  defineComponent,
  h,
  type PropType,
  type Ref,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { useFormReset, useOutsidePress, useOverlayLayer, useSync } from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { declaredItems } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const SelectContext = /* @__PURE__ */ createContext<
  BindingOf<SelectController> & {
    readonly trigger: Ref<HTMLElement | null>;
    readonly name: () => string | undefined;
    readonly disabled: () => boolean | undefined;
    readonly attrAriaDescribedby: () => string | undefined;
    readonly attrAriaLabel: () => string | undefined;
    readonly attrAriaLabelledby: () => string | undefined;
  }
>("Select");

export const Select = /* @__PURE__ */ defineComponent({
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
    ownerHeld("Select", props, ["modelValue", "open"]);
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
      attrAriaDescribedby: () => attrs["aria-describedby"] as string | undefined,
      attrAriaLabel: () => attrs["aria-label"] as string | undefined,
      attrAriaLabelledby: () => attrs["aria-labelledby"] as string | undefined,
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
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          class: ["wui-select", attrs.class],
        },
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

export const SelectTrigger = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...partProps(
          fieldValidityProps(
            controller.getTriggerProps(),
            field?.read(),
            formFieldInvalid(form?.read(), root.name()),
            {
              "aria-label": (attrs["aria-label"] as string | undefined) ?? root.attrAriaLabel(),
              "aria-labelledby":
                (attrs["aria-labelledby"] as string | undefined) ??
                ((attrs["aria-label"] as string | undefined) !== undefined
                  ? undefined
                  : root.attrAriaLabelledby()),
              "aria-describedby":
                (attrs["aria-describedby"] as string | undefined) ?? root.attrAriaDescribedby(),
            },
          ),
          {
            disabled: root.disabled(),
            ...without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          },
        ),
        ref: root.trigger,
        ...diagnosed({ label: "SelectTrigger", visible: "SelectTrigger" }),
        class: ["wui-select__trigger", attrs.class],
      });
    };
  },
});

/** What the trigger reads: the chosen option's label, or the placeholder. */
export const SelectValue = /* @__PURE__ */ defineComponent({
  name: "WuiSelectValue",
  inheritAttrs: false,
  props: {
    /** What the trigger reads while nothing is chosen. Default: the strings table's. */
    placeholder: String,
  },
  setup(props, { attrs }) {
    const env = useConfig();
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
          (props.placeholder ?? stringsOf(env, "select", selectStrings)?.placeholder),
      );
    };
  },
});

export const SelectContent = /* @__PURE__ */ defineComponent({
  name: "WuiSelectContent",
  inheritAttrs: false,
  props: {
    /**
     * Called when a press lands outside the list and its trigger. Call `event.preventDefault()`
     * to keep it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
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
      () => props.onInteractOutside,
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => content.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.trigger.value,
          offset: 4,
          matchWidth: true,
          onDismiss: () => root.read().close(),
        }),
    );
    return () => {
      const controller = root.read();
      if (!controller.isOpen()) return null;
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(
          controller.getContentProps(labelOf(root.trigger.value)),
          withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
        ),
        ref: content,
        ...diagnosed({ overlay: ["Select"] }),
        class: ["wui-select__content", attrs.class],
      });
    };
  },
});

export const SelectItem = /* @__PURE__ */ defineComponent({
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
    uniqueValue(root, "Select", "SelectItem", () => props.value);
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getItemProps(controller.indexOf(props.value)), attrs),
        ...diagnosed({ name: "SelectItem", visible: "SelectItem" }, props.asChild),
        class: ["wui-select__item", attrs.class],
      });
    };
  },
});
