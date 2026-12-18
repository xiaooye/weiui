// Generated from packages/core/src/blueprint/components/card.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 9d999fa0fef37082
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/slots";

/** The classes of Card's variants, by prop and value. */
const cardVariants = {
  variant: { elevated: "", outlined: "wui-card--outlined", filled: "wui-card--filled" },
} as const;

export const Card = defineComponent({
  name: "WuiCard",
  inheritAttrs: false,
  props: {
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
      return props.asChild
        ? asChild(slots.default?.(), {
            ...semanticPart("card", "root", { variant: props.variant }),
            ...attrs,
            class: ["wui-card", cardVariants.variant[props.variant], attrs.class],
          })
        : h(
            "div",
            {
              ...semanticPart("card", "root", { variant: props.variant }),
              ...attrs,
              class: ["wui-card", cardVariants.variant[props.variant], attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});

export const CardHeader = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-card__header", attrs.class] })
        : h("div", { ...attrs, class: ["wui-card__header", attrs.class] }, slots.default?.());
    };
  },
});

export const CardContent = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-card__content", attrs.class] })
        : h("div", { ...attrs, class: ["wui-card__content", attrs.class] }, slots.default?.());
    };
  },
});

export const CardFooter = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), { ...attrs, class: ["wui-card__footer", attrs.class] })
        : h("div", { ...attrs, class: ["wui-card__footer", attrs.class] }, slots.default?.());
    };
  },
});
