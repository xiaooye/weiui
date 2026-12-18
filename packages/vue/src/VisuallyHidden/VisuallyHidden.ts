// Generated from packages/core/src/blueprint/components/visually-hidden.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated f4987c55bb3424f9
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";

/** Read by assistive technology, and not shown. */
export const VisuallyHidden = /* @__PURE__ */ defineComponent({
  name: "WuiVisuallyHidden",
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
          : h("span", ownProps, slots.default?.()))({
        ...semanticPart("visually-hidden", "root"),
        ...attrs,
        class: ["wui-sr-only", attrs.class],
      });
    };
  },
});
