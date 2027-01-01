// Generated from packages/core/src/blueprint/components/heading.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated be7b850825a5df2b
import { atSize, atSizes, type HeadingAt, semanticPart } from "@weiui/core";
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
     * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
     * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
     * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
     * leaves unset comes from the next smaller one, then from the component's own props. It may
     * set `size`.
     */
    at: { type: Object as PropType<HeadingAt> },
    /**
     * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search
     * of the page and a copy still have all of it.
     */
    lines: Number,
    /**
     * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
     * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
     */
    wrap: { type: String as PropType<"anywhere" | "pre-wrap"> },
    /** The side its lines are set on, in the direction of the text. */
    align: { type: String as PropType<"start" | "center" | "end"> },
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
            "data-at": atSizes(props.at),
            class: [
              "wui-heading",
              !(props.size !== undefined) &&
                props.level !== undefined &&
                `wui-heading--${props.level}`,
              props.size !== undefined && `wui-heading--${props.size}`,
              props.lines !== undefined && "wui-lines",
              props.wrap === "anywhere" && "wui-wrap-anywhere",
              props.wrap === "pre-wrap" && "wui-wrap-pre",
              props.align === "start" && "wui-text-start",
              props.align === "center" && "wui-text-center",
              props.align === "end" && "wui-text-end",
              attrs.class,
            ],
          },
          {
            "--wui-lines": props.lines,
            "font-size": atSize(props.at, props.size ?? props.level, "--wui-heading-size"),
            "font-weight": atSize(props.at, props.size ?? props.level, "--wui-heading-weight"),
          },
        ),
        slots.default?.(),
      );
    };
  },
});
