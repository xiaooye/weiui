// Generated from packages/core/src/blueprint/components/stack.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated f5a0edd584cae13a
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** The classes of Stack's variants, by prop and value. */
const stackVariants = { direction: { column: "", row: "wui-stack--row" } } as const;

export const Stack = /* @__PURE__ */ defineComponent({
  name: "WuiStack",
  inheritAttrs: false,
  props: {
    /** The gap between children: a spacing token step (0–8). */
    gap: Number,
    direction: { type: String as PropType<"column" | "row">, default: "column" },
    wrap: { type: Boolean, default: false },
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
          : h("div", ownProps, slots.default?.()))(
        addStyle(
          {
            ...semanticPart("stack", "root"),
            ...attrs,
            class: [
              "wui-stack",
              stackVariants.direction[props.direction],
              props.wrap && "wui-stack--wrap",
              attrs.class,
            ],
          },
          { gap: props.gap === undefined ? undefined : `var(--wui-spacing-${props.gap})` },
        ),
      );
    };
  },
});
