// Generated from packages/core/src/blueprint/components/icon-tile.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 8163545acafc872b
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { useConfig } from "../binding/config";
import { addStyle } from "../binding/part-props";

/** The classes of IconTile's variants, by prop and value. */
const iconTileVariants = {
  size: { sm: "wui-icon-tile--sm", md: "", lg: "wui-icon-tile--lg" },
  shape: { box: "", round: "wui-icon-tile--round" },
  variant: { solid: "", soft: "wui-icon-tile--soft" },
} as const;

/** An icon on a small ground of its color: the sign of a service, or of a group of settings. */
export const IconTile = /* @__PURE__ */ defineComponent({
  name: "WuiIconTile",
  inheritAttrs: false,
  props: {
    /** The color of its ground, any CSS color. Default: the theme's accent. */
    color: String,
    /** @remarks 18, 38 or 48 pixels. */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: undefined },
    /** @remarks `round` is a circle, for a sign that says how something is. */
    shape: { type: String as PropType<"box" | "round">, default: undefined },
    /** @remarks `soft` is as quiet as a control, and only the icon has the color. */
    variant: { type: String as PropType<"solid" | "soft">, default: undefined },
    /**
     * Render the single child element in place of this part's own element, with the part's props
     * merged onto it; what the part would render inside it is the child's own.
     */
    asChild: Boolean,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(supplied, { attrs, slots }) {
    const env = useConfig();
    const fallback = { size: "md", shape: "box", variant: "solid" };
    const props = new Proxy(supplied, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (value !== undefined || !Object.hasOwn(fallback, key)) return value;
        const name = key as keyof typeof fallback;
        return env().defaults?.IconTile?.[name] ?? fallback[name];
      },
    }) as typeof supplied & {
      [K in keyof typeof fallback]: Exclude<(typeof supplied)[K], undefined>;
    };
    return () => {
      return ((ownProps) =>
        props.asChild
          ? asChild(slots.default?.(), ownProps)
          : h("span", ownProps, slots.default?.()))(
        addStyle(
          {
            ...semanticPart("icon-tile", "root"),
            "aria-hidden": "true",
            ...attrs,
            class: [
              "wui-icon-tile",
              iconTileVariants.size[props.size],
              iconTileVariants.shape[props.shape],
              iconTileVariants.variant[props.variant],
              attrs.class,
            ],
          },
          { "--wui-icon-tile-color": props.color },
        ),
      );
    };
  },
});
