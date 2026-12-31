// Generated from packages/core/src/blueprint/components/grid.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 65d6e4241cc72921
import {
  atGap,
  atInset,
  atSizes,
  atTracks,
  atValue,
  cssValue,
  type GridAt,
  type SpacingInset,
  semanticPart,
} from "@weiui/core";
import { defineComponent, h, type PropType, type SlotsType, type VNode } from "vue";
import { asChild } from "../binding/as-child";
import { addStyle } from "../binding/part-props";

/** Lays its children out in rows and columns, as a grid container. */
export const Grid = /* @__PURE__ */ defineComponent({
  name: "WuiGrid",
  inheritAttrs: false,
  props: {
    /**
     * The number of equal columns, CSS `grid-template-columns` as `repeat(n, minmax(0, 1fr))`:
     * each takes an equal share, and long content wraps or overflows its own column rather than
     * widening it. A whole number above 0; `templateColumns`, when given, is used over it.
     */
    columns: Number,
    /**
     * The number of equal rows, CSS `grid-template-rows` as `repeat(n, minmax(0, 1fr))`: each
     * takes an equal share, and long content wraps or overflows its own row rather than widening
     * it. A whole number above 0; `templateRows`, when given, is used over it.
     */
    rows: Number,
    /**
     * CSS `grid-template-columns` as written: any track list CSS takes, `minmax()`,
     * `repeat(auto-fill, …)` / `repeat(auto-fit, …)`, named lines, or `subgrid`. Used over
     * `columns`. A value with `;`, `{` or `}` in it is no value of one property and is left out.
     */
    templateColumns: String,
    /**
     * CSS `grid-template-rows` as written: any track list CSS takes, `minmax()`,
     * `repeat(auto-fill, …)` / `repeat(auto-fit, …)`, named lines, or `subgrid`. Used over
     * `rows`. A value with `;`, `{` or `}` in it is no value of one property and is left out.
     */
    templateRows: String,
    /**
     * The named areas, CSS `grid-template-areas` as written: one quoted string a row (`'"head
     * head" "nav main"'`), `.` for a cell of none; a `GridItem`'s `area` places it in one. A
     * value with `;`, `{` or `}` in it is left out.
     */
    templateAreas: String,
    /**
     * How the items not placed are placed, CSS `grid-auto-flow`: filling each `row` or each
     * `column` in turn, and with `dense` filling earlier holes with later items. `dense` draws
     * items in an order other than the page's, which a keyboard and a screen reader still follow
     * (WCAG 1.3.2, 2.4.3): use it only where that order means nothing. Unset: `row`.
     */
    autoFlow: {
      type: String as PropType<"row" | "column" | "dense" | "row dense" | "column dense">,
    },
    /**
     * The size of each column the template does not make, CSS `grid-auto-columns` as written:
     * `auto`, `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset:
     * `auto`.
     */
    autoColumns: String,
    /**
     * The size of each row the template does not make, CSS `grid-auto-rows` as written: `auto`,
     * `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset: `auto`.
     */
    autoRows: String,
    /** The `gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`). */
    gap: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * The `row-gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`).
     * Over `gap` for the rows.
     */
    rowGap: {
      type: Number as PropType<
        0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24
      >,
    },
    /**
     * The `column-gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`).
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
     * Where each item sits in its area along the inline axis (a row), CSS `justify-items`; a
     * `GridItem`'s `justifySelf` overrides it. `start` / `end` follow the writing direction.
     * Unset: `normal` (stretched).
     */
    justifyItems: {
      type: String as PropType<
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
     * Where each item sits in its area along the block axis (a column), CSS `align-items`; a
     * `GridItem`'s `alignSelf` overrides it. Unset: `normal` (stretched).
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
        | "baseline"
        | "first baseline"
        | "last baseline"
      >,
    },
    /**
     * Where the columns sit, and how they share the free space, when they are narrower than the
     * grid, CSS `justify-content`: `stretch` grows the `auto` columns. Unset: `normal` (packed at
     * the start).
     */
    justifyContent: {
      type: String as PropType<
        | "normal"
        | "start"
        | "end"
        | "center"
        | "stretch"
        | "space-between"
        | "space-around"
        | "space-evenly"
      >,
    },
    /**
     * Where the rows sit, and how they share the free space, when they are shorter than the grid,
     * CSS `align-content`: `stretch` grows the `auto` rows. Unset: `normal` (packed at the
     * start).
     */
    alignContent: {
      type: String as PropType<
        | "normal"
        | "start"
        | "end"
        | "center"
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
     * set the columns and their template, `templateRows`, the gaps, the paddings, `justifyItems`,
     * `alignItems` and `justifyContent`.
     */
    at: { type: Object as PropType<GridAt> },
    /**
     * Whether it lays out inline with the text around it, CSS `display: inline-grid`, rather than
     * as a block (`display: grid`).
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
          : h("div", ownProps, slots.default?.()))(
        addStyle(
          {
            ...semanticPart("grid", "root"),
            ...attrs,
            "data-at": atSizes(props.at),
            "data-auto-flow": props.autoFlow,
            "data-gap": props.gap,
            "data-row-gap": props.rowGap,
            "data-column-gap": props.columnGap,
            "data-justify-items": props.justifyItems,
            "data-align-items": props.alignItems,
            "data-justify-content": props.justifyContent,
            "data-align-content": props.alignContent,
            "data-inline": props.inline ? "" : undefined,
            class: [
              "wui-grid",
              (props.columns !== undefined || props.templateColumns !== undefined) &&
                "wui-grid--columns",
              (props.rows !== undefined || props.templateRows !== undefined) && "wui-grid--rows",
              attrs.class,
            ],
          },
          {
            "grid-template-columns": atTracks(
              props.at,
              "columns",
              props.templateColumns,
              props.columns,
            ),
            "grid-template-rows": atTracks(props.at, "rows", props.templateRows, props.rows),
            "grid-template-areas": cssValue(props.templateAreas),
            "grid-auto-columns": cssValue(props.autoColumns),
            "grid-auto-rows": cssValue(props.autoRows),
            "padding-inline": atInset(props.at, "paddingInline", props.paddingInline),
            "padding-block": atInset(props.at, "paddingBlock", props.paddingBlock),
            "row-gap": atGap(props.at, "rowGap", props.rowGap, props.gap),
            "column-gap": atGap(props.at, "columnGap", props.columnGap, props.gap),
            "justify-items": atValue(props.at, "justifyItems", props.justifyItems, "normal"),
            "align-items": atValue(props.at, "alignItems", props.alignItems, "normal"),
            "justify-content": atValue(props.at, "justifyContent", props.justifyContent, "normal"),
          },
        ),
      );
    };
  },
});
