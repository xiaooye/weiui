// Generated from packages/core/src/blueprint/components/text.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated f47660695af25f8f
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";

/** Body text in one of the type scale's sizes and colours. */
export const Text = /* @__PURE__ */ defineComponent({
  name: "WuiText",
  inheritAttrs: false,
  props: {
    /** Its size on the type scale. */
    size: { type: String as PropType<"xs" | "sm" | "base" | "lg" | "xl">, default: "base" },
    /** Its colour token. */
    color: {
      type: String as PropType<"foreground" | "muted" | "primary" | "destructive" | "success">,
      default: "foreground",
    },
    /** Its weight. */
    weight: { type: String as PropType<"regular" | "medium" | "semibold" | "bold"> },
    /** The element it is. */
    as: { type: String as PropType<"p" | "span" | "div">, default: "p" },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        `${props.as}`,
        {
          ...semanticPart("text", "root"),
          ...attrs,
          class: [
            "wui-text",
            props.size !== undefined && `wui-text--${props.size}`,
            props.weight !== undefined && `wui-text--weight-${props.weight}`,
            !(props.color === "foreground") &&
              props.color !== undefined &&
              `wui-text--${props.color}`,
            attrs.class,
          ],
        },
        slots.default?.(),
      );
    };
  },
});
