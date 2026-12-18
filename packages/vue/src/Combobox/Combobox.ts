// Generated from packages/core/src/blueprint/components/combobox.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 86768824adec4689
import {
  type ComboboxController,
  createComboboxController,
  type ListboxFilter,
  labelOf,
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
import { createContext } from "../binding/context";
import { useOutsidePress, useOverlayLayer } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild, declaredItems } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const ComboboxContext = createContext<
  BindingOf<ComboboxController> & { readonly input: Ref<HTMLElement | null> }
>("Combobox");

export const Combobox = defineComponent({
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
    const env = useWeiUI();
    const generatedId = useId();
    const input = ref<HTMLElement | null>(null);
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
        locale: () => env.locale(),
        strings: () => env.strings("combobox"),
      }),
    );
    ComboboxContext.provide({ ...binding, input });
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
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-combobox", attrs.class] },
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

export const ComboboxInput = defineComponent({
  name: "WuiComboboxInput",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = ComboboxContext.use("ComboboxInput");
    return () => {
      const controller = root.read();
      return h("input", {
        ...partProps(
          controller.getInputProps(),
          withListener({ type: "text", ...attrs }, "onInput", (event: Event) => {
            if (event.defaultPrevented) return;
            controller.setInputValue((event.currentTarget as HTMLInputElement).value);
          }),
        ),
        ref: root.input,
        class: ["wui-combobox__input", attrs.class],
      });
    };
  },
});

export const ComboboxContent = defineComponent({
  name: "WuiComboboxContent",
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
    const root = ComboboxContext.use("ComboboxContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value, root.input.value],
      root.controller,
      () => root.read().isOpen(),
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => content.value,
      () => ({ anchor: root.input.value, offset: 4, matchWidth: true }),
    );
    return () => {
      const controller = root.read();
      if (!controller.isOpen()) return null;
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(
              controller.getContentProps(labelOf(root.input.value)),
              withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
            ),
            ref: content,
            class: ["wui-combobox__content", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(
                controller.getContentProps(labelOf(root.input.value)),
                withListener(attrs, "onMousedown", (event: Event) => event.preventDefault()),
              ),
              ref: content,
              class: ["wui-combobox__content", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const ComboboxItem = defineComponent({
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
    return () => {
      const controller = root.read();
      if (!(controller.indexOf(props.value) >= 0)) return null;
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getItemProps(controller.indexOf(props.value)), attrs),
            class: ["wui-combobox__item", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(controller.getItemProps(controller.indexOf(props.value)), attrs),
              class: ["wui-combobox__item", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

/** What the list shows while no option is left in it. */
export const ComboboxEmpty = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getEmptyProps(), attrs),
            class: ["wui-combobox__empty", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(controller.getEmptyProps(), attrs),
              class: ["wui-combobox__empty", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});
