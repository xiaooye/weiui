// Generated from packages/core/src/blueprint/components/badge.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 59f429460355efaa
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/slots";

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

export const Badge = defineComponent({
  name: "WuiBadge",
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<"solid" | "soft" | "outline">, default: "solid" },
    color: {
      type: String as PropType<"primary" | "destructive" | "success" | "warning">,
      default: "primary",
    },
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
      return props.asChild
        ? asChild(slots.default?.(), {
            ...semanticPart("badge", "root", { variant: props.variant, size: props.size }),
            ...attrs,
            class: [
              "wui-badge",
              badgeVariants.variant[props.variant],
              badgeVariants.color[props.color],
              badgeVariants.size[props.size],
              attrs.class,
            ],
          })
        : h(
            "span",
            {
              ...semanticPart("badge", "root", { variant: props.variant, size: props.size }),
              ...attrs,
              class: [
                "wui-badge",
                badgeVariants.variant[props.variant],
                badgeVariants.color[props.color],
                badgeVariants.size[props.size],
                attrs.class,
              ],
            },
            slots.default?.(),
          );
    };
  },
});
