// Generated from packages/core/src/blueprint/components/text.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 52a0483658564c6e
import { semanticPart, spacingInset } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { addStyle } from "../binding/part-props";

/** Body text in one of the type scale's sizes and colours. */
export const Text = /* @__PURE__ */ defineComponent({
  name: "WuiText",
  inheritAttrs: false,
  props: {
    /** Its size on the type scale. */
    size: {
      type: String as PropType<"xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "4xl">,
      default: "base",
    },
    /** Its colour token. */
    color: {
      type: String as PropType<
        "foreground" | "muted" | "primary" | "destructive" | "success" | "warning"
      >,
      default: "foreground",
    },
    /** Its weight. */
    weight: { type: String as PropType<"regular" | "medium" | "semibold" | "bold"> },
    /** The height of its lines. Unset: `normal`. */
    leading: { type: String as PropType<"tight" | "normal" | "relaxed" | "loose"> },
    /**
     * Figures of one width, so that a time or a count that changes does not move what is beside
     * it.
     */
    numeric: Boolean,
    /**
     * A line through it, for what no longer holds (an old price, a thing done). It is drawn, not
     * read out: say it in words too.
     */
    strike: Boolean,
    /**
     * The room between its edges and what it holds, on every side: a step of the spacing scale
     * (`--wui-spacing-<step>`). Unset: its own.
     */
    padding: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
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
    /**
     * For a line among others that take turns (a song's lyrics): `false` draws it faint and at
     * three quarters of its size, `true` brings it back, and it takes the room of its full size
     * either way. Left out, it is an ordinary text.
     */
    focus: { type: Boolean, default: undefined },
    /** The element it is. */
    as: { type: String as PropType<"p" | "span" | "div">, default: "p" },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs, slots }) {
    return () => {
      return h(
        `${props.as}`,
        addStyle(
          {
            ...semanticPart("text", "root"),
            ...attrs,
            class: [
              "wui-text",
              props.size !== undefined && `wui-text--${props.size}`,
              props.weight !== undefined && `wui-text--weight-${props.weight}`,
              !(props.color === "foreground") &&
                props.color !== undefined &&
                `wui-text--${props.color}`,
              props.leading !== undefined && `wui-text--leading-${props.leading}`,
              props.numeric && "wui-text--numeric",
              props.strike && "wui-text--strike",
              props.focus !== undefined && "wui-text--turn",
              props.focus === false && "wui-text--waiting",
              props.lines !== undefined && "wui-lines",
              props.wrap === "anywhere" && "wui-wrap-anywhere",
              props.wrap === "pre-wrap" && "wui-wrap-pre",
              props.align === "start" && "wui-text-start",
              props.align === "center" && "wui-text-center",
              props.align === "end" && "wui-text-end",
              attrs.class,
            ],
          },
          { "--wui-lines": props.lines, padding: spacingInset(props.padding) },
        ),
        slots.default?.(),
      );
    };
  },
});
