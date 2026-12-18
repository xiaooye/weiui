// Generated from packages/core/src/blueprint/components/grid.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 91252e48125971b7
import { gridColumns, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { addStyle } from "../binding/part-props";
import { asChild } from "../binding/slots";

/** Lays its content out in equal columns. */
export const Grid = defineComponent({
  name: "WuiGrid",
  inheritAttrs: false,
  props: {
    /** The number of equal columns, or a `grid-template-columns` value as written. */
    columns: { type: [Number, String] as PropType<string | number> },
    /** The gap between its items: a spacing token step (0–8). */
    gap: Number,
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
        ? asChild(
            slots.default?.(),
            addStyle(
              { ...semanticPart("grid", "root"), ...attrs, class: ["wui-grid", attrs.class] },
              {
                "grid-template-columns": gridColumns(props.columns),
                gap: props.gap === undefined ? undefined : `var(--wui-spacing-${props.gap})`,
              },
            ),
          )
        : h(
            "div",
            addStyle(
              { ...semanticPart("grid", "root"), ...attrs, class: ["wui-grid", attrs.class] },
              {
                "grid-template-columns": gridColumns(props.columns),
                gap: props.gap === undefined ? undefined : `var(--wui-spacing-${props.gap})`,
              },
            ),
            slots.default?.(),
          );
    };
  },
});
