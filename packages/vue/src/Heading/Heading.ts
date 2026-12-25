// Generated from packages/core/src/blueprint/components/heading.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 1a9c52c49eb382c0
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { addStyle } from "../binding/part-props";

/** A heading of a given level, `h1` to `h6`. */
export const Heading = /* @__PURE__ */ defineComponent({
  name: "WuiHeading",
  inheritAttrs: false,
  props: {
    /** Its level in the page's outline. */
    level: { type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>, default: 2 },
    /**
     * The level it looks like, where its place in the outline asks for another size. Default: its
     * `level`. `display` is larger than any of them, for the first words of a page.
     */
    size: { type: [Number, String] as PropType<2 | 3 | 4 | 5 | "display"> },
    /**
     * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search
     * of the page and a copy still have all of it.
     */
    lines: Number,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        `h${props.level}`,
        addStyle(
          {
            ...semanticPart("heading", "root"),
            ...attrs,
            class: [
              "wui-heading",
              !(props.size !== undefined) &&
                props.level !== undefined &&
                `wui-heading--${props.level}`,
              props.size !== undefined && `wui-heading--${props.size}`,
              props.lines !== undefined && "wui-lines",
              attrs.class,
            ],
          },
          { "--wui-lines": props.lines },
        ),
        slots.default?.(),
      );
    };
  },
});
