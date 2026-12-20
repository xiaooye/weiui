// Generated from packages/core/src/blueprint/components/card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 2d8773d7057d46fe
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";

/** The classes of Card's variants, by prop and value. */
const cardVariants = {
  variant: { elevated: "", outlined: "wui-card--outlined", filled: "wui-card--filled" },
} as const;

export const Card = /* @__PURE__ */ defineComponent({
  name: "WuiCard",
  inheritAttrs: false,
  props: {
    /** @remarks Surface treatment of the card: elevated, outlined or filled. */
    variant: { type: String as PropType<"elevated" | "outlined" | "filled">, default: "elevated" },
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
        ...semanticPart("card", "root", { variant: props.variant }),
        ...attrs,
        class: ["wui-card", cardVariants.variant[props.variant], attrs.class],
      });
    };
  },
});

export const CardHeader = /* @__PURE__ */ defineComponent({
  name: "WuiCardHeader",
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
        class: ["wui-card__header", attrs.class],
      });
    };
  },
});

export const CardContent = /* @__PURE__ */ defineComponent({
  name: "WuiCardContent",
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
        class: ["wui-card__content", attrs.class],
      });
    };
  },
});

export const CardFooter = /* @__PURE__ */ defineComponent({
  name: "WuiCardFooter",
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
        class: ["wui-card__footer", attrs.class],
      });
    };
  },
});
