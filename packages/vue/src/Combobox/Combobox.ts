import { type ComboboxController, createComboboxController, labelOf } from "@weiui/core";
import { defineComponent, h, type Ref, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { useOutsidePress, useOverlayLayer } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { declaredItems } from "../binding/slots";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

interface ComboboxContextValue extends CoreBinding<ComboboxController> {
  /** The field: a press on it is not one outside the list. */
  readonly input: Ref<HTMLInputElement | null>;
}
const ComboboxContext = createContext<ComboboxContextValue>("Combobox");

/** A press in the list keeps focus in the field. */
const keepFocus = (event: Event) => event.preventDefault();

export const Combobox = defineComponent({
  name: "WuiCombobox",
  inheritAttrs: false,
  props: {
    /** The chosen value (`v-model`), when the owner holds it. */
    modelValue: { type: String, default: undefined },
    /** The value chosen at first, when the combobox holds its own state. */
    defaultValue: { type: String, default: "" },
    /** The text in the field (`v-model:inputValue`), when the owner holds it: to filter by. */
    inputValue: { type: String, default: undefined },
    /** Open the list as the field takes focus. */
    openOnFocus: { type: Boolean, default: true },
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    disabled: Boolean,
    /** The combobox's ID; its parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:inputValue": (_value: string) => true,
  },
  slots: Object as SlotsType<{
    default?: (state: { value: string; inputValue: string; open: boolean }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createComboboxController({
        id: props.id ?? generatedId,
        defaultValue: props.defaultValue,
        value: () => props.modelValue,
        inputValue: () => props.inputValue,
        onValueChange: (value) => emit("update:modelValue", value),
        onInputValueChange: (value) => emit("update:inputValue", value),
        openOnFocus: () => props.openOnFocus,
        disabled: () => props.disabled,
        // The list is rendered only while open.
        closedContent: "unmounted",
      }),
    );
    ComboboxContext.provide({ ...binding, input: ref(null) });
    let seeded = false;
    return () => {
      const controller = binding.read();
      const { value, inputValue } = binding.state.value;
      const children = slots.default?.({
        value: props.modelValue ?? value,
        inputValue: props.inputValue ?? inputValue,
        open: controller.isOpen(),
      });
      // The options as rendered now — the owner narrows them to the text — before any part.
      controller.syncItems(declaredItems(children, ComboboxItem));
      // The field reads the label of the value chosen at first: known only once the items are.
      if (!seeded) {
        seeded = true;
        const chosen = controller.getSelectedItem();
        if (chosen !== undefined && props.inputValue === undefined && inputValue === "")
          controller.syncInputValue(chosen.label);
      }
      const hidden = controller.getHiddenInputProps(props.name, props.required, props.disabled);
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-combobox", attrs.class] },
        [children, props.name === undefined ? null : h("input", partProps(hidden))],
      );
    };
  },
});

export const ComboboxInput = defineComponent({
  name: "WuiComboboxInput",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const { controller, read, input } = ComboboxContext.use("ComboboxInput");
    const typed = (event: Event) => {
      if (!event.defaultPrevented)
        controller.setInputValue((event.currentTarget as HTMLInputElement).value);
    };
    return () =>
      h("input", {
        ...partProps(
          read().getInputProps(),
          withListener({ type: "text", ...attrs }, "onInput", typed),
        ),
        ref: input,
        class: ["wui-combobox__input", attrs.class],
      });
  },
});

export const ComboboxContent = defineComponent({
  name: "WuiComboboxContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { controller, read, input } = ComboboxContext.use("ComboboxContent");
    const content = ref<HTMLElement | null>(null);
    const open = () => read().isOpen();
    useOutsidePress(() => [content.value, input.value], controller, open);
    // In the top layer, below the field and at least as wide, where the browser can; measured
    // otherwise.
    useOverlayLayer(
      open,
      () => content.value,
      () => ({
        anchor: input.value,
        offset: 4,
        matchWidth: true,
      }),
    );
    return () =>
      open()
        ? h(
            "div",
            {
              // Named as the field is named, never by the text in it.
              ...partProps(
                read().getContentProps(labelOf(input.value)),
                withListener(attrs, "onMousedown", keepFocus),
              ),
              ref: content,
              class: ["wui-combobox__content", attrs.class],
            },
            slots.default?.(),
          )
        : null;
  },
});

export const ComboboxItem = defineComponent({
  name: "WuiComboboxItem",
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    /** Out of reach: the arrows pass over it, and a click chooses nothing. */
    disabled: Boolean,
  },
  setup(props, { attrs, slots }) {
    const { read } = ComboboxContext.use("ComboboxItem");
    return () => {
      const controller = read();
      return h(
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
  setup(_props, { attrs, slots }) {
    const { read } = ComboboxContext.use("ComboboxEmpty");
    return () => {
      const controller = read();
      if (controller.getItems().length > 0) return null;
      return h(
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
