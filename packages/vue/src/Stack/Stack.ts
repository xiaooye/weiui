// Generated from packages/core/src/blueprint/components/stack.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 824934e47998ad35
import { semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";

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
     * Whether it lays out inline with the text around it, CSS `display: inline-flex`, rather than
     * as a block (`display: flex`).
     */
    inline: Boolean,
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
          : h("div", ownProps, slots.default?.()))({
        ...semanticPart("stack", "root"),
        ...attrs,
        "data-direction": props.direction,
        "data-wrap": props.wrap,
        "data-gap": props.gap,
        "data-row-gap": props.rowGap,
        "data-column-gap": props.columnGap,
        "data-justify-content": props.justifyContent,
        "data-align-items": props.alignItems,
        "data-align-content": props.alignContent,
        "data-inline": props.inline ? "" : undefined,
        class: ["wui-stack", attrs.class],
      });
    };
  },
});
