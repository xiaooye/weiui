import { createTabsController, type TabsController } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { type CoreBinding, useCoreController } from "../binding/use-core-controller";

const TabsContext = createContext<CoreBinding<TabsController>>("Tabs");

export const Tabs = defineComponent({
  name: "WuiTabs",
  inheritAttrs: false,
  props: {
    /** The selected tab (`v-model`), when the owner holds it. */
    modelValue: { type: String, default: undefined },
    /** The tab selected at first, when the tabs hold their own state. */
    defaultValue: { type: String, default: "" },
    orientation: {
      type: String as PropType<"horizontal" | "vertical">,
      default: "horizontal",
    },
    /** `automatic`: the keys select as they move; `manual`: Enter or Space selects. */
    activationMode: {
      type: String as PropType<"automatic" | "manual">,
      default: "automatic",
    },
    /** Whether the arrow keys wrap from the last tab to the first and back. */
    loop: { type: Boolean, default: true },
    /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
    id: String,
  },
  emits: { "update:modelValue": (_value: string) => true },
  slots: Object as SlotsType<{ default?: (state: { value: string }) => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = useCoreController(() =>
      createTabsController({
        id: props.id ?? generatedId,
        defaultValue: props.defaultValue,
        value: () => props.modelValue,
        onValueChange: (value) => emit("update:modelValue", value),
        orientation: () => props.orientation,
        activationMode: () => props.activationMode,
        loop: () => props.loop,
      }),
    );
    TabsContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        { ...partProps(controller.getRootProps(), attrs), class: ["wui-tabs", attrs.class] },
        slots.default?.({ value: props.modelValue ?? binding.state.value.value }),
      );
    };
  },
});

/** The list of tabs: name it with `aria-label` or `aria-labelledby`. */
export const TabsList = defineComponent({
  name: "WuiTabsList",
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    const { read } = TabsContext.use("TabsList");
    return () =>
      h(
        "div",
        { ...partProps(read().getListProps(), attrs), class: ["wui-tabs__list", attrs.class] },
        slots.default?.(),
      );
  },
});

export const TabsTrigger = defineComponent({
  name: "WuiTabsTrigger",
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    disabled: Boolean,
  },
  setup(props, { attrs, slots }) {
    const { read } = TabsContext.use("TabsTrigger");
    return () =>
      h(
        "button",
        {
          ...partProps(read().getTriggerProps(props.value, props.disabled), attrs),
          class: ["wui-tabs__trigger", attrs.class],
        },
        slots.default?.(),
      );
  },
});

export const TabsContent = defineComponent({
  name: "WuiTabsContent",
  inheritAttrs: false,
  props: { value: { type: String, required: true } },
  setup(props, { attrs, slots }) {
    const { read } = TabsContext.use("TabsContent");
    return () =>
      h(
        "div",
        {
          ...partProps(read().getContentProps(props.value), attrs),
          class: ["wui-tabs__content", attrs.class],
        },
        slots.default?.(),
      );
  },
});
