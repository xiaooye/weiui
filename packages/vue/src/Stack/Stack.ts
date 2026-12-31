// Generated from packages/core/src/blueprint/components/stack.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b7fcdb2ad0b1b936
import {
  atGap,
  atInset,
  atSizes,
  atValue,
  type SpacingInset,
  type StackAt,
  semanticPart,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** Lays its children out in one direction, as a flex container. */
export const Stack = /* @__PURE__ */ defineComponent({
  name: "WuiStack",
  inheritAttrs: false,
  props: {
    /**
     * The main axis, CSS `flex-direction`: `row` follows the text's inline direction (right to
     * left in a right-to-left page). The `-reverse` values draw the children in the opposite
     * order to the page's, which a keyboard and a screen reader still follow (WCAG 1.3.2, 2.4.3):
     * reverse only where that order means nothing.
     */
    direction: {
      type: String as PropType<"row" | "row-reverse" | "column" | "column-reverse">,
      default: "column",
    },
    /**
     * Whether its items wrap onto more lines, CSS `flex-wrap`: `wrap-reverse` stacks the lines in
     * the opposite order.
     */
    wrap: { type: String as PropType<"nowrap" | "wrap" | "wrap-reverse">, default: "nowrap" },
    /** The `gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`). */
    gap: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * The `row-gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`). Over
     * `gap` for the rows.
     */
    rowGap: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * The `column-gap` between its items: a step of the spacing scale (`--wui-spacing-<step>`).
     * Over `gap` for the columns.
     */
    columnGap: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * The room between its edges and its items, CSS `padding-inline`: a step of the spacing scale
     * for both sides, or two for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`).
     */
    paddingInline: { type: [Array, Number] as PropType<SpacingInset> },
    /**
     * The room between its edges and its items, CSS `padding-block`: a step of the spacing scale
     * for both sides, or two for its top and its bottom (`[5, 2.5]`; as an attribute, `"5 2.5"`).
     */
    paddingBlock: { type: [Array, Number] as PropType<SpacingInset> },
    /**
     * How the free space on the main axis is shared out, CSS `justify-content`. Unset: `normal`
     * (packed at the start).
     */
    justifyContent: {
      type: String as PropType<
        | "normal"
        | "start"
        | "end"
        | "center"
        | "flex-start"
        | "flex-end"
        | "space-between"
        | "space-around"
        | "space-evenly"
      >,
    },
    /**
     * Where its items sit on the cross axis, CSS `align-items`; a `StackItem`'s `alignSelf`
     * overrides it. Unset: `normal` (stretched).
     */
    alignItems: {
      type: String as PropType<
        | "normal"
        | "stretch"
        | "start"
        | "end"
        | "center"
        | "self-start"
        | "self-end"
        | "flex-start"
        | "flex-end"
        | "baseline"
        | "first baseline"
        | "last baseline"
      >,
    },
    /**
     * How its lines share the free space on the cross axis, CSS `align-content`: only once the
     * items wrap (`wrap`). Unset: `normal`.
     */
    alignContent: {
      type: String as PropType<
        | "normal"
        | "start"
        | "end"
        | "center"
        | "flex-start"
        | "flex-end"
        | "stretch"
        | "space-between"
        | "space-around"
        | "space-evenly"
      >,
    },
    /**
     * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
     * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
     * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
     * leaves unset comes from the next smaller one, then from the component's own props. It may
     * set `direction`, `wrap`, the gaps, the paddings, `alignItems` and `justifyContent`.
     */
    at: { type: Object as PropType<StackAt> },
    /**
     * Whether it lays out inline with the text around it, CSS `display: inline-flex`, rather than
     * as a block (`display: flex`).
     */
    inline: Boolean,
    /** `dark` has what it holds in the dark theme, whatever the page's: controls over a picture. */
    tone: { type: String as PropType<"dark"> },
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
            ...semanticPart("stack", "root"),
            ...attrs,
            "data-at": atSizes(props.at),
            "data-direction": props.direction,
            "data-wrap": props.wrap,
            "data-gap": props.gap,
            "data-row-gap": props.rowGap,
            "data-column-gap": props.columnGap,
            "data-justify-content": props.justifyContent,
            "data-align-items": props.alignItems,
            "data-align-content": props.alignContent,
            "data-inline": props.inline ? "" : undefined,
            class: ["wui-stack", props.tone === "dark" && "dark", attrs.class],
          },
          {
            "padding-inline": atInset(props.at, "paddingInline", props.paddingInline),
            "padding-block": atInset(props.at, "paddingBlock", props.paddingBlock),
            "row-gap": atGap(props.at, "rowGap", props.rowGap, props.gap),
            "column-gap": atGap(props.at, "columnGap", props.columnGap, props.gap),
            "flex-direction": atValue(props.at, "direction", props.direction, "column"),
            "flex-wrap": atValue(props.at, "wrap", props.wrap, "nowrap"),
            "align-items": atValue(props.at, "alignItems", props.alignItems, "normal"),
            "justify-content": atValue(props.at, "justifyContent", props.justifyContent, "normal"),
          },
        ),
      );
    };
  },
});
