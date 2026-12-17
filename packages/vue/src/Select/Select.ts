import { createSelectController, labelOf, type SelectController } from "@weiui/core";
import { defineComponent, h, type Ref, ref, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { useOutsidePress, useOverlayLayer } from "../binding/page";
import { partProps, withListener } from "../binding/part-props";
import { declaredItems } from "../binding/slots";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

interface SelectContextValue extends CoreBinding<SelectController> {
  /** The trigger: a press on it is not one outside the list. */
  readonly trigger: Ref<HTMLElement | null>;
  readonly disabled: () => boolean;
}
const SelectContext = createContext<SelectContextValue>("Select");

/** A press in the list keeps focus where it is: on the trigger, which takes the keys. */
const keepFocus = (event: Event) => event.preventDefault();

export const Select = defineComponent({
  name: "WuiSelect",
  inheritAttrs: false,
  props: {
    /** The chosen value (`v-model`), when the owner holds it. */
    modelValue: { type: String, default: undefined },
    /** The value chosen at first, when the select holds its own state. */
    defaultValue: { type: String, default: "" },
    /** The name the value is submitted under with a form: a hidden input carries it. */
    name: String,
    /** The form is invalid while no value is chosen. */
    required: Boolean,
    disabled: Boolean,
    /** The select's ID; its parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  emits: { "update:modelValue": (_value: string) => true },
  slots: Object as SlotsType<{
    default?: (state: { value: string; open: boolean }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createSelectController({
        id: props.id ?? generatedId,
        defaultValue: props.defaultValue,
        value: () => props.modelValue,
        onValueChange: (value) => emit("update:modelValue", value),
        // The list is rendered only while open.
        closedContent: "unmounted",
      }),
    );
    SelectContext.provide({ ...binding, trigger: ref(null), disabled: () => props.disabled });
    return () => {
      const controller = binding.read();
      const value = props.modelValue ?? binding.state.value.value;
      const children = slots.default?.({ value, open: controller.isOpen() });
      // The options as declared, before any part renders: the trigger reads the chosen one's
      // label while the list is closed, the server included.
      controller.syncItems(declaredItems(children, SelectItem));
      const hidden = controller.getHiddenInputProps(props.name, props.required, props.disabled);
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-select", attrs.class] },
        [children, props.name === undefined ? null : h("input", partProps(hidden))],
      );
    };
  },
});

export const SelectTrigger = defineComponent({
  name: "WuiSelectTrigger",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read, trigger, disabled } = SelectContext.use("SelectTrigger");
    return () =>
      h(
        "button",
        {
          ...partProps(read().getTriggerProps(), { disabled: disabled() || undefined, ...attrs }),
          ref: trigger,
          class: ["wui-select__trigger", attrs.class],
        },
        slots.default?.(),
      );
  },
});

export const SelectValue = defineComponent({
  name: "WuiSelectValue",
  props: {
    /** What the trigger reads while nothing is chosen. */
    placeholder: { type: String, default: "Select…" },
  },
  setup(props) {
    const { read } = SelectContext.use("SelectValue");
    return () => {
      const label = read().getSelectedItem()?.label;
      return h(
        "span",
        { class: ["wui-select__value", label ? undefined : "wui-select__value--placeholder"] },
        label || props.placeholder,
      );
    };
  },
});

export const SelectContent = defineComponent({
  name: "WuiSelectContent",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { controller, read, trigger } = SelectContext.use("SelectContent");
    const content = ref<HTMLElement | null>(null);
    const open = () => read().isOpen();
    useOutsidePress(() => [content.value, trigger.value], controller, open);
    // In the top layer, below the trigger and at least as wide, where the browser can; measured
    // otherwise.
    useOverlayLayer(
      open,
      () => content.value,
      () => ({
        anchor: trigger.value,
        offset: 4,
        matchWidth: true,
      }),
    );
    return () =>
      open()
        ? h(
            "div",
            {
              // Named as the trigger is named, never by the trigger's value.
              ...partProps(
                read().getContentProps(labelOf(trigger.value)),
                withListener(attrs, "onMousedown", keepFocus),
              ),
              ref: content,
              class: ["wui-select__content", attrs.class],
            },
            slots.default?.(),
          )
        : null;
  },
});

export const SelectItem = defineComponent({
  name: "WuiSelectItem",
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    /** Out of reach: the arrows pass over it, and a click chooses nothing. */
    disabled: Boolean,
  },
  setup(props, { attrs, slots }) {
    const { read } = SelectContext.use("SelectItem");
    return () => {
      const controller = read();
      return h(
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
