// Generated from packages/core/src/blueprint/components/badge.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 44e684fbc6b91a09
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";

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
    variant: { type: String as PropType<"solid" | "soft" | "outline">, default: undefined },
    /** @remarks Semantic color of the badge. */
    color: {
      type: String as PropType<"primary" | "destructive" | "success" | "warning">,
      default: undefined,
    },
    /** @remarks Badge height, padding and typography scale. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(supplied, { attrs, slots }) {
    const env = useConfig();
    const fallback = { variant: "solid", color: "primary", size: "md" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.Badge?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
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
