// Generated from packages/core/src/blueprint/components/aspect-ratio.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated bf0df58f401828aa
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** Holds its content to one ratio of width to height. */
export const AspectRatio = /* @__PURE__ */ defineComponent({
  name: "WuiAspectRatio",
  inheritAttrs: false,
  props: {
    /** The ratio, width over height. */
    ratio: { type: Number, default: 1.7777777777777777 },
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
            ...semanticPart("aspect-ratio", "root"),
            ...attrs,
            class: ["wui-aspect-ratio", attrs.class],
          },
          { "aspect-ratio": props.ratio },
        ),
      );
    };
  },
});
