// Generated from packages/core/src/blueprint/components/container.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 09e32dc3ff685416
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { addStyle } from "../binding/part-props";
import { asChild } from "../binding/slots";

/** Centres its content and bounds its width. */
export const Container = defineComponent({
  name: "WuiContainer",
  inheritAttrs: false,
  props: {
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
      return props.asChild
        ? asChild(
            slots.default?.(),
            addStyle(
              {
                ...semanticPart("container", "root"),
                ...attrs,
                class: ["wui-container", attrs.class],
              },
              { "max-inline-size": props.maxWidth },
            ),
          )
        : h(
            "div",
            addStyle(
              {
                ...semanticPart("container", "root"),
                ...attrs,
                class: ["wui-container", attrs.class],
              },
              { "max-inline-size": props.maxWidth },
            ),
            slots.default?.(),
          );
    };
  },
});
