// Generated from packages/core/src/blueprint/components/sidebar-submenu.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 97defeafbbf8ca84
import { createSidebarSubmenuController, type SidebarSubmenuController } from "@weiui/core";
import { defineComponent, h, type SlotsType, useId, type VNode } from "vue";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const SidebarSubMenuContext =
  /* @__PURE__ */ createContext<BindingOf<SidebarSubmenuController>>("SidebarSubMenu");

export const SidebarSubMenu = /* @__PURE__ */ defineComponent({
  name: "WuiSidebarSubMenu",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's open, while it holds one: shown as given, and changes are only reported.
     * `v-model:open`.
     */
    open: { type: Boolean, default: undefined },
    /** The open at first, while it holds its own state. */
    defaultOpen: Boolean,
    /** Its button's label; the `label` slot can stand in. */
    label: String,
  },
  emits: { "update:open": (_value: boolean) => true },
  slots: Object as SlotsType<{
    icon?: () => VNode[];
    label?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    ownerHeld("SidebarSubMenu", props, ["open"]);
    const binding = bindController(() =>
      createSidebarSubmenuController({
        id: props.id ?? generatedId,
        open: () => props.open,
        defaultOpen: props.defaultOpen,
        onOpenChange: (value) => emit("update:open", value),
        closedContent: "unmounted",
      }),
    );
    SidebarSubMenuContext.provide(binding);
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          class: ["wui-sidebar__submenu", attrs.class],
        },
        [
          h(
            "button",
            {
              ...partProps(controller.getTriggerProps()),
              class: ["wui-sidebar__item", "wui-sidebar__submenu-trigger"],
            },
            [
              slots.icon !== undefined
                ? h("span", { "aria-hidden": "true", class: "wui-sidebar__icon" }, slots.icon?.())
                : null,
              h("span", { class: "wui-sidebar__label" }, slots.label?.() ?? props.label),
              h(
                "span",
                {
                  ...partProps(controller.getIndicatorProps()),
                  class: "wui-sidebar__submenu-chevron",
                },
                "▸",
              ),
            ],
          ),
          controller.isOpen()
            ? h(
                "div",
                {
                  ...partProps(controller.getContentProps()),
                  class: "wui-sidebar__submenu-children",
                },
                slots.default?.(),
              )
            : null,
        ],
      );
    };
  },
});
