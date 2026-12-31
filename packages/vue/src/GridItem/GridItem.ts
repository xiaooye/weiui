// Generated from packages/core/src/blueprint/components/grid-item.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 46b1992a14b1d565
import { atLine, atSizes, atValue, type GridItemAt, semanticPart } from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** One item of a grid, with its own placement and alignment. */
export const GridItem = /* @__PURE__ */ defineComponent({
  name: "WuiGridItem",
  inheritAttrs: false,
  props: {
    /**
     * Where it is placed among the columns, CSS `grid-column` as written: a line, a span, or both
     * (`"2"`, `"span 2"`, `"1 / -1"` for every column, `"2 / span 3"`). Used over `columnSpan`. A
     * value with `;`, `{` or `}` in it is left out.
     */
    column: String,
    /**
     * Where it is placed among the rows, CSS `grid-row` as written: a line, a span, or both
     * (`"2"`, `"span 2"`, `"1 / -1"` for every row, `"2 / span 3"`). Used over `rowSpan`. A value
     * with `;`, `{` or `}` in it is left out.
     */
    row: String,
    /**
     * How many columns it spans from where it is placed, CSS `grid-column` as `span n`: a whole
     * number above 0. Not used while `column` is given.
     */
    columnSpan: Number,
    /**
     * How many rows it spans from where it is placed, CSS `grid-row` as `span n`: a whole number
     * above 0. Not used while `row` is given.
     */
    rowSpan: Number,
    /**
     * The named area it fills, CSS `grid-area` with one of its grid's `templateAreas` names
     * (`"main"`). Written as `grid-column` and `grid-row` set to the name, the same lines; while
     * it is given, `column`, `row` and their spans are not used. A value with `;`, `{` or `}` in
     * it is left out.
     */
    area: String,
    /**
     * Where it sits in its area along the inline axis (a row), CSS `justify-self`, over its
     * grid's `justifyItems`; `start` / `end` follow the writing direction. Unset: `auto` (the
     * grid's).
     */
    justifySelf: {
      type: String as PropType<
        | "auto"
        | "normal"
        | "stretch"
        | "start"
        | "end"
        | "center"
        | "self-start"
        | "self-end"
        | "baseline"
        | "first baseline"
        | "last baseline"
      >,
    },
    /**
     * Where it sits in its area along the block axis (a column), CSS `align-self`, over its
     * grid's `alignItems`. Unset: `auto` (the grid's).
     */
    alignSelf: {
      type: String as PropType<
        | "auto"
        | "normal"
        | "stretch"
        | "start"
        | "end"
        | "center"
        | "self-start"
        | "self-end"
        | "baseline"
        | "first baseline"
        | "last baseline"
      >,
    },
    /**
     * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
     * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
     * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
     * leaves unset comes from the next smaller one, then from the component's own props. It may
     * set all of its props but `area`.
     */
    at: { type: Object as PropType<GridItemAt> },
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
            ...semanticPart("grid-item", "root"),
            ...attrs,
            "data-at": atSizes(props.at),
            "data-justify-self": props.justifySelf,
            "data-align-self": props.alignSelf,
            class: ["wui-grid__item", attrs.class],
          },
          {
            "grid-column": atLine(props.at, "column", props.column, props.columnSpan, props.area),
            "grid-row": atLine(props.at, "row", props.row, props.rowSpan, props.area),
            "justify-self": atValue(props.at, "justifySelf", props.justifySelf, "auto"),
            "align-self": atValue(props.at, "alignSelf", props.alignSelf, "auto"),
          },
        ),
      );
    };
  },
});
