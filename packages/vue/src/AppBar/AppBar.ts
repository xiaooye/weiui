// Generated from packages/core/src/blueprint/components/app-bar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated e55115b20c64a2a3
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/slots";

export const AppBar = defineComponent({
  name: "WuiAppBar",
  inheritAttrs: false,
  props: {
    /** How it stays on the page as it scrolls. */
    position: { type: String as PropType<"static" | "sticky" | "fixed">, default: "sticky" },
    /** Its background. */
    color: { type: String as PropType<"surface" | "primary" | "transparent">, default: "surface" },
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
        ? asChild(slots.default?.(), {
            ...semanticPart("app-bar", "root"),
            ...attrs,
            "data-position": props.position,
            "data-color": props.color,
            class: ["wui-app-bar", attrs.class],
          })
        : h(
            "header",
            {
              ...semanticPart("app-bar", "root"),
              ...attrs,
              "data-position": props.position,
              "data-color": props.color,
              class: ["wui-app-bar", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

/** Its brand. */
export const AppBarBrand = defineComponent({
  name: "WuiAppBarBrand",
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
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-app-bar__brand", attrs.class] })
        : h("div", { ...attrs, class: ["wui-app-bar__brand", attrs.class] }, slots.default?.());
    };
  },
});

/** Its navigation: name it with `aria-label`. */
export const AppBarNav = defineComponent({
  name: "WuiAppBarNav",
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
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-app-bar__nav", attrs.class] })
        : h("nav", { ...attrs, class: ["wui-app-bar__nav", attrs.class] }, slots.default?.());
    };
  },
});

/** A page of its navigation, as a button. */
export const AppBarLink = defineComponent({
  name: "WuiAppBarLink",
  inheritAttrs: false,
  props: {
    /** Whether it is the current page. */
    active: Boolean,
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
        ? asChild(slots.default?.(), {
            ...{ type: "button", ...attrs },
            "data-active": props.active ? "" : undefined,
            "aria-current": props.active ? "page" : undefined,
            class: ["wui-app-bar__link", attrs.class],
          })
        : h(
            "button",
            {
              ...{ type: "button", ...attrs },
              "data-active": props.active ? "" : undefined,
              "aria-current": props.active ? "page" : undefined,
              class: ["wui-app-bar__link", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

/** Its actions. */
export const AppBarActions = defineComponent({
  name: "WuiAppBarActions",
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
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-app-bar__actions", attrs.class] })
        : h("div", { ...attrs, class: ["wui-app-bar__actions", attrs.class] }, slots.default?.());
    };
  },
});
