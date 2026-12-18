// Generated from packages/core/src/blueprint/components/tabs.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e83d4bc978b82e05
import {
  createTabsController,
  type TabsActivationMode,
  type TabsController,
  type TabsOrientation,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { asChild } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const TabsContext = createContext<BindingOf<TabsController>>("Tabs");

export const Tabs = defineComponent({
  name: "WuiTabs",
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
    orientation: { type: String as PropType<TabsOrientation>, default: "horizontal" },
    /** Whether the arrow keys wrap from the last tab to the first and back. */
    loop: { type: Boolean, default: true },
    activationMode: { type: String as PropType<TabsActivationMode>, default: "automatic" },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:modelValue": (_value: string) => true },
  slots: Object as SlotsType<{ default?: (scope: { value: string }) => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = bindController(() =>
      createTabsController({
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        orientation: () => props.orientation,
        loop: () => props.loop,
        activationMode: () => props.activationMode,
      }),
    );
    TabsContext.provide(binding);
    return () => {
      const controller = binding.read();
      return props.asChild
        ? asChild(slots.default?.({ value: props.modelValue ?? binding.state.value.value }), {
            ...partProps(controller.getRootProps(), attrs),
            class: ["wui-tabs", attrs.class],
          })
        : h(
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
  props: {
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = TabsContext.use("TabsList");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getListProps(), attrs),
            class: ["wui-tabs__list", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(controller.getListProps(), attrs),
              class: ["wui-tabs__list", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const TabsTrigger = defineComponent({
  name: "WuiTabsTrigger",
  inheritAttrs: false,
  props: {
    /** The value of the tab, unique in its tabs. */
    value: { type: String, required: true },
    disabled: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = TabsContext.use("TabsTrigger");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getTriggerProps(props.value, props.disabled), attrs),
            class: ["wui-tabs__trigger", attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(controller.getTriggerProps(props.value, props.disabled), attrs),
              class: ["wui-tabs__trigger", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const TabsContent = defineComponent({
  name: "WuiTabsContent",
  inheritAttrs: false,
  props: {
    /** The value of the tab whose panel it is. */
    value: { type: String, required: true },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = TabsContext.use("TabsContent");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getContentProps(props.value), attrs),
            class: ["wui-tabs__content", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(controller.getContentProps(props.value), attrs),
              class: ["wui-tabs__content", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});
