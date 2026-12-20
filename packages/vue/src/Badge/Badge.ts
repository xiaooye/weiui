// Generated from packages/core/src/blueprint/components/badge.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 152e3c298d8a0d2e
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";

/** The classes of Badge's variants, by prop and value. */
const badgeVariants = {
  variant: { solid: "wui-badge--solid", soft: "wui-badge--soft", outline: "wui-badge--outline" },
  color: {
    primary: "",
    destructive: "wui-badge--destructive",
    success: "wui-badge--success",
    warning: "wui-badge--warning",
  },
  size: { sm: "wui-badge--sm", md: "", lg: "wui-badge--lg" },
} as const;

export const Badge = /* @__PURE__ */ defineComponent({
  name: "WuiBadge",
  inheritAttrs: false,
  props: {
    /** @remarks Visual treatment of the badge: solid, soft or outlined. */
    variant: { type: String as PropType<"solid" | "soft" | "outline">, default: "solid" },
    /** @remarks Semantic color of the badge. */
    color: {
      type: String as PropType<"primary" | "destructive" | "success" | "warning">,
      default: "primary",
    },
    /** @remarks Badge height, padding and typography scale. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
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
          : h("span", ownProps, slots.default?.()))({
        ...semanticPart("badge", "root", { variant: props.variant, size: props.size }),
        ...attrs,
        class: [
          "wui-badge",
          badgeVariants.variant[props.variant],
          badgeVariants.color[props.color],
          badgeVariants.size[props.size],
          attrs.class,
        ],
      });
    };
  },
});
