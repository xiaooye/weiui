// Generated from packages/core/src/blueprint/components/sidebar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 4252b66d5b22e473
import { createSidebarController, type SidebarController, textContentOf } from "@weiui/core";
import {
  defineComponent,
  h,
  onMounted,
  onUpdated,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { createContext } from "../binding/context";
import { partProps } from "../binding/part-props";
import { useWeiUI } from "../binding/provider";
import { asChild } from "../binding/slots";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const SidebarContext = createContext<BindingOf<SidebarController>>("Sidebar");

export const Sidebar = defineComponent({
  name: "WuiSidebar",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's collapsed, while it holds one: shown as given, and changes are only reported.
     * `v-model:collapsed`.
     */
    collapsed: { type: Boolean, default: undefined },
    /** The collapsed at first, while it holds its own state. */
    defaultCollapsed: Boolean,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  emits: { "update:collapsed": (_value: boolean) => true },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const binding = bindController(() =>
      createSidebarController({
        id: props.id ?? generatedId,
        collapsed: () => props.collapsed,
        defaultCollapsed: props.defaultCollapsed,
        onCollapsedChange: (value) => emit("update:collapsed", value),
      }),
    );
    SidebarContext.provide(binding);
    return () => {
      const controller = binding.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getRootProps(), attrs),
            class: ["wui-sidebar", attrs.class],
          })
        : h(
            "aside",
            { ...partProps(controller.getRootProps(), attrs), class: ["wui-sidebar", attrs.class] },
            slots.default?.(),
          );
    };
  },
});

export const SidebarHeader = defineComponent({
  name: "WuiSidebarHeader",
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
    return () => {
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-sidebar__header", attrs.class] })
        : h("div", { ...attrs, class: ["wui-sidebar__header", attrs.class] }, slots.default?.());
    };
  },
});

export const SidebarContent = defineComponent({
  name: "WuiSidebarContent",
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
    return () => {
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-sidebar__content", attrs.class] })
        : h("div", { ...attrs, class: ["wui-sidebar__content", attrs.class] }, slots.default?.());
    };
  },
});

export const SidebarFooter = defineComponent({
  name: "WuiSidebarFooter",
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
    return () => {
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-sidebar__footer", attrs.class] })
        : h("div", { ...attrs, class: ["wui-sidebar__footer", attrs.class] }, slots.default?.());
    };
  },
});

/** The button that narrows and widens the sidebar: named "Toggle sidebar". */
export const SidebarTrigger = defineComponent({
  name: "WuiSidebarTrigger",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const env = useWeiUI();
    const root = SidebarContext.use("SidebarTrigger");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getTriggerProps(), {
            "aria-label": env.strings("sidebar")?.toggle,
            ...attrs,
          }),
          class: ["wui-sidebar__trigger", attrs.class],
        },
        slots.default?.() ??
          h(
            "span",
            { "aria-hidden": "true", class: "wui-sidebar__trigger-icon" },
            controller.isCollapsed() ? "☰" : "←",
          ),
      );
    };
  },
});

/** An item: a button named by its label, which stays its name while collapsed. */
export const SidebarItem = defineComponent({
  name: "WuiSidebarItem",
  inheritAttrs: false,
  props: {
    /** The current page's item: `aria-current`. */
    active: Boolean,
    /** Its name while the sidebar is collapsed. Default: its label's text. */
    tooltip: String,
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ icon?: () => VNode[]; default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    const root = SidebarContext.use("SidebarItem");
    const label = ref<HTMLElement | null>(null);
    const localLabel = ref("");
    onMounted(() => {
      localLabel.value = textContentOf(label.value);
    });
    onUpdated(() => {
      localLabel.value = textContentOf(label.value);
    });
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(
              controller.getItemProps({
                active: props.active,
                label: props.tooltip ?? localLabel.value,
              }),
              { type: "button", ...attrs },
            ),
            class: ["wui-sidebar__item", attrs.class],
          })
        : h(
            "button",
            {
              ...partProps(
                controller.getItemProps({
                  active: props.active,
                  label: props.tooltip ?? localLabel.value,
                }),
                { type: "button", ...attrs },
              ),
              class: ["wui-sidebar__item", attrs.class],
            },
            [
              slots.icon !== undefined
                ? h("span", { "aria-hidden": "true", class: "wui-sidebar__icon" }, slots.icon?.())
                : null,
              h("span", { ref: label, class: "wui-sidebar__label" }, slots.default?.()),
            ],
          );
    };
  },
});

export const SidebarGroup = defineComponent({
  name: "WuiSidebarGroup",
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
    const root = SidebarContext.use("SidebarGroup");
    return () => {
      const controller = root.read();
      return props.asChild
        ? asChild(slots.default?.(), {
            ...partProps(controller.getGroupProps(), attrs),
            class: ["wui-sidebar__group", attrs.class],
          })
        : h(
            "div",
            {
              ...partProps(controller.getGroupProps(), attrs),
              class: ["wui-sidebar__group", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const SidebarGroupLabel = defineComponent({
  name: "WuiSidebarGroupLabel",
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
    return () => {
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-sidebar__group-label", attrs.class] })
        : h(
            "div",
            { ...attrs, class: ["wui-sidebar__group-label", attrs.class] },
            slots.default?.(),
          );
    };
  },
});
