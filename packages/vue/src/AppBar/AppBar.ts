// Generated from packages/core/src/blueprint/components/app-bar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated ea9428de1376d37f
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { diagnosed } from "../binding/diagnostics";

export const AppBar = /* @__PURE__ */ defineComponent({
  name: "WuiAppBar",
  inheritAttrs: false,
  props: {
    /** `none`: it has no padding of its own, for content that brings its own. */
    padding: { type: String as PropType<"none"> },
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("header", ownProps, slots.default?.()))({
        ...semanticPart("app-bar", "root"),
        ...attrs,
        "data-position": props.position,
        "data-color": props.color,
        class: ["wui-app-bar", props.padding === "none" && "wui-p-0", attrs.class],
      });
    };
  },
});

/** Its brand. */
export const AppBarBrand = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...attrs,
        class: ["wui-app-bar__brand", attrs.class],
      });
    };
  },
});

/** Its navigation: name it with `aria-label`. */
export const AppBarNav = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("nav", ownProps, slots.default?.()))({
        ...attrs,
        class: ["wui-app-bar__nav", attrs.class],
      });
    };
  },
});

/** A page of its navigation, as a button. */
export const AppBarLink = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("button", ownProps, slots.default?.()))({
        ...{ type: "button", ...attrs },
        "data-active": props.active ? "" : undefined,
        "aria-current": props.active ? "page" : undefined,
        ...diagnosed({ name: "AppBarLink", visible: "AppBarLink" }, props.asChild),
        class: ["wui-app-bar__link", attrs.class],
      });
    };
  },
});

/** Its actions. */
export const AppBarActions = /* @__PURE__ */ defineComponent({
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
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("div", ownProps, slots.default?.()))({
        ...attrs,
        class: ["wui-app-bar__actions", attrs.class],
      });
    };
  },
});
