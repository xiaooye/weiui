// Generated from packages/core/src/blueprint/components/container.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated c83ad5507dc4a10e
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** Centres its content and bounds its width. */
export const Container = /* @__PURE__ */ defineComponent({
  name: "WuiContainer",
  inheritAttrs: false,
  props: {
    /** `none`: it has no padding of its own, for content that brings its own. */
    padding: { type: String as PropType<"none"> },
    /** Its greatest inline size: any CSS length ("80ch", "1200px"). */
    maxWidth: String,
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
            ...semanticPart("container", "root"),
            ...attrs,
            class: ["wui-container", props.padding === "none" && "wui-p-0", attrs.class],
          },
          { "max-inline-size": props.maxWidth },
        ),
      );
    };
  },
});
