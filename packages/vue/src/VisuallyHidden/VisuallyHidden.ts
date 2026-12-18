// Generated from packages/core/src/blueprint/components/visually-hidden.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated ccafc29f854e43bb
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/slots";

/** Read by assistive technology, and not shown. */
export const VisuallyHidden = defineComponent({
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
      return props.asChild
        ? asChild(slots.default?.(), {
            ...semanticPart("visually-hidden", "root"),
            ...attrs,
            class: ["wui-sr-only", attrs.class],
          })
        : h(
            "span",
            {
              ...semanticPart("visually-hidden", "root"),
              ...attrs,
              class: ["wui-sr-only", attrs.class],
            },
            slots.default?.(),
          );
    };
  },
});
