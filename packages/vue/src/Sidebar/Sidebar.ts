// Generated from packages/core/src/blueprint/components/sidebar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 37c4f47693f69535
import {
  createSidebarController,
  type SidebarController,
  sidebarStrings,
  textContentOf,
} from "@weiui/core";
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
import { asChild } from "../binding/as-child";
import { stringsOf, useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const SidebarContext =
  /* @__PURE__ */ createContext<BindingOf<SidebarController>>("Sidebar");

const SidebarGroupContext = /* @__PURE__ */ createContext<{ readonly key: string }>("SidebarGroup");

export const Sidebar = /* @__PURE__ */ defineComponent({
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
    ownerHeld("Sidebar", props, ["collapsed"]);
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("aside", ownProps, slots.default?.()))({
        ...partProps(controller.getRootProps(), attrs),
        class: ["wui-sidebar", attrs.class],
      });
    };
  },
});

export const SidebarHeader = /* @__PURE__ */ defineComponent({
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
    const root = SidebarContext.use("SidebarHeader");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getHeaderProps(), attrs),
        class: ["wui-sidebar__header", attrs.class],
      });
    };
  },
});

export const SidebarContent = /* @__PURE__ */ defineComponent({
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
    const root = SidebarContext.use("SidebarContent");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getContentProps(), attrs),
        class: ["wui-sidebar__content", attrs.class],
      });
    };
  },
});

export const SidebarFooter = /* @__PURE__ */ defineComponent({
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
    const root = SidebarContext.use("SidebarFooter");
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getFooterProps(), attrs),
        class: ["wui-sidebar__footer", attrs.class],
      });
    };
  },
});

/** The button that narrows and widens the sidebar: named "Toggle sidebar". */
export const SidebarTrigger = /* @__PURE__ */ defineComponent({
  name: "WuiSidebarTrigger",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const env = useConfig();
    const root = SidebarContext.use("SidebarTrigger");
    return () => {
      const controller = root.read();
      return h(
        "button",
        {
          ...partProps(controller.getTriggerProps(), {
            "aria-label": stringsOf(env, "sidebar", sidebarStrings)?.toggle,
            ...attrs,
          }),
          ...diagnosed({ name: "SidebarTrigger", visible: "SidebarTrigger" }),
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
export const SidebarItem = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, [
              slots.icon !== undefined
                ? h("span", { "aria-hidden": "true", class: "wui-sidebar__icon" }, slots.icon?.())
                : null,
              h("span", { ref: label, class: "wui-sidebar__label" }, slots.default?.()),
            ]))({
        ...partProps(
          controller.getItemProps({
            active: props.active,
            label: props.tooltip ?? localLabel.value,
          }),
          { type: "button", ...attrs },
        ),
        ...diagnosed({ name: "SidebarItem", visible: "SidebarItem" }, props.asChild),
        class: ["wui-sidebar__item", attrs.class],
      });
    };
  },
});

/** A group of items, labelled by the SidebarGroupLabel inside it. */
export const SidebarGroup = /* @__PURE__ */ defineComponent({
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
    SidebarGroupContext.provide({
      get key() {
        return localKey.value;
      },
    });
    const partId = useId();
    const localKey = ref(partId);
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getGroupProps(localKey.value), attrs),
        class: ["wui-sidebar__group", attrs.class],
      });
    };
  },
});

/** A heading over a group of items. Inside a SidebarGroup, it names the group. */
export const SidebarGroupLabel = /* @__PURE__ */ defineComponent({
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
    const root = SidebarContext.use("SidebarGroupLabel");
    const sidebarGroup = SidebarGroupContext.optional();
    return () => {
      const controller = root.read();
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...partProps(controller.getGroupLabelProps(sidebarGroup?.key), attrs),
        class: ["wui-sidebar__group-label", attrs.class],
      });
    };
  },
});
