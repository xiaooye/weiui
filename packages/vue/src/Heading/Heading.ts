// Generated from packages/core/src/blueprint/components/heading.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 92899a8dfa60465e
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";

/** A heading of a given level, `h1` to `h6`. */
export const Heading = /* @__PURE__ */ defineComponent({
  name: "WuiHeading",
  inheritAttrs: false,
  props: {
    /** Its level in the page's outline. */
    level: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 2 },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        `h${props.level}`,
        {
          ...semanticPart("heading", "root"),
          ...attrs,
          class: [
            "wui-heading",
            props.level !== undefined && `wui-heading--${props.level}`,
            attrs.class,
          ],
        },
        slots.default?.(),
      );
    };
  },
});
