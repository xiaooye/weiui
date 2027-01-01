// Generated from packages/core/src/blueprint/components/combobox.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated ea4288f4b49b9dd7
import {
  type ComboboxController,
  createComboboxController,
  fieldValidityProps,
  formFieldInvalid,
  type ListboxFilter,
  labelOf,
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
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld, uniqueValue } from "../binding/diagnostics";
import { useOutsidePress, useOverlayLayer } from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { declaredItems } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const ComboboxContext = /* @__PURE__ */ createContext<
  BindingOf<ComboboxController> & {
    readonly input: Ref<HTMLElement | null>;
    readonly name: () => string | undefined;
    readonly attrAriaDescribedby: () => string | undefined;
    readonly attrAriaLabel: () => string | undefined;
    readonly attrAriaLabelledby: () => string | undefined;
  }
>("Combobox");

export const Combobox = /* @__PURE__ */ defineComponent({
  name: "WuiCombobox",
  inheritAttrs: false,
  props: {
    /**
     * The owner's inputValue, while it holds one: shown as given, and changes are only reported.
     * `v-model:inputValue`.
     */
    inputValue: String,
    /** The text at first. While absent, the label of the item chosen at first, if any. */
    defaultInputValue: String,
    /**
     * The filter that narrows the items to those the text asks for, read each time it is needed
     * (`labelContains` is the usual one). While there is none, every item is shown.
     */
    filter: { type: Function as PropType<ListboxFilter> },
    /** Open as the input takes focus. */
    openOnFocus: { type: Boolean, default: true },
    /**
     * As the text changes, highlight the first item it leaves, so that Enter takes the best
     * match. While the list is empty, its first place stays highlighted for the items still to
     * come. Without it, typing leaves nothing highlighted.
     */
    autoHighlight: { type: Boolean, default: false },
    /** Disables the whole control: the input, and every key and press. */
    disabled: Boolean,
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
  },
  emits: {
    "update:inputValue": (_value: string) => true,
    "update:modelValue": (_value: string) => true,
    "update:open": (_value: boolean) => true,
  },
  slots: Object as SlotsType<{
    default?: (scope: { value: string; inputValue: string; open: boolean }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const input = ref<HTMLElement | null>(null);
    ownerHeld("Combobox", props, ["modelValue", "open"]);
    const binding = bindController(() =>
      createComboboxController({
        inputValue: () => props.inputValue,
        defaultInputValue: props.defaultInputValue,
        onInputValueChange: (value) => emit("update:inputValue", value),
        filter: () => props.filter,
        openOnFocus: () => props.openOnFocus,
        autoHighlight: () => props.autoHighlight,
        disabled: () => props.disabled,
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        open: () => props.open,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
        loop: () => props.loop,
        locale: () => env().locale,
        strings: () => env().strings?.combobox,
      }),
    );
    ComboboxContext.provide({
      ...binding,
      input,
      name: () => props.name,
      attrAriaDescribedby: () => attrs["aria-describedby"] as string | undefined,
      attrAriaLabel: () => attrs["aria-label"] as string | undefined,
      attrAriaLabelledby: () => attrs["aria-labelledby"] as string | undefined,
    });
    return () => {
      const controller = binding.read();
      const children = slots.default?.({
        value: props.modelValue ?? binding.state.value.value,
        inputValue: props.inputValue ?? binding.state.value.inputValue,
        open: controller.isOpen(),
      });
      controller.syncItems(declaredItems(children, ComboboxItem));
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          class: ["wui-combobox", attrs.class],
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
        ],
      );
    };
  },
});

export const ComboboxInput = /* @__PURE__ */ defineComponent({
  name: "WuiComboboxInput",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = ComboboxContext.use("ComboboxInput");
    const field = FieldContext.optional();
    const form = FormContext.optional();
    return () => {
      const controller = root.read();
      return h("input", {
        ...partProps(
          fieldValidityProps(
            controller.getInputProps(),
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
          withListener(
            {
              type: "text",
              ...without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
            },
            "onInput",
            (event: Event) => {
              if (event.defaultPrevented) return;
              controller.setInputValue((event.currentTarget as HTMLInputElement).value);
            },
          ),
        ),
        ref: root.input,
        ...diagnosed({ label: "ComboboxInput", visible: "ComboboxInput" }),
        class: ["wui-combobox__input", attrs.class],
      });
    };
  },
});

export const ComboboxContent = /* @__PURE__ */ defineComponent({
  name: "WuiComboboxContent",
  inheritAttrs: false,
  props: {
    /**
     * Called when a press lands outside the list and its field. Call `event.preventDefault()` to
     * keep it open.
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
    const root = ComboboxContext.use("ComboboxContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value, root.input.value],
      root.controller,
      () => root.read().isOpen(),
      () => props.onInteractOutside,
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => content.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.input.value,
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
          controller.getContentProps(labelOf(root.input.value)),
          withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
        ),
        ref: content,
        ...diagnosed({ overlay: ["Combobox"] }),
        class: ["wui-combobox__content", attrs.class],
      });
    };
  },
});

export const ComboboxItem = /* @__PURE__ */ defineComponent({
  name: "WuiComboboxItem",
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
    const root = ComboboxContext.use("ComboboxItem");
    uniqueValue(root, "Combobox", "ComboboxItem", () => props.value);
    return () => {
      const controller = root.read();
      if (!(controller.indexOf(props.value) >= 0)) return null;
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getItemProps(controller.indexOf(props.value)), attrs),
        ...diagnosed({ name: "ComboboxItem", visible: "ComboboxItem" }, props.asChild),
        class: ["wui-combobox__item", attrs.class],
      });
    };
  },
});

/** What the list shows while no option is left in it. */
export const ComboboxEmpty = /* @__PURE__ */ defineComponent({
  name: "WuiComboboxEmpty",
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
    const root = ComboboxContext.use("ComboboxEmpty");
    return () => {
      const controller = root.read();
      if (!(controller.getItems().length === 0)) return null;
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getEmptyProps(), attrs),
        class: ["wui-combobox__empty", attrs.class],
      });
    };
  },
});
