// Generated from packages/core/src/blueprint/components/grid.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 9233310eeb07d83a
"use client";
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
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** Lays its children out in rows and columns, as a grid container. */
export interface GridProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "alignContent"
    | "alignItems"
    | "asChild"
    | "at"
    | "autoColumns"
    | "autoFlow"
    | "autoRows"
    | "children"
    | "columnGap"
    | "columns"
    | "gap"
    | "inline"
    | "justifyContent"
    | "justifyItems"
    | "paddingBlock"
    | "paddingInline"
    | "rowGap"
    | "rows"
    | "templateAreas"
    | "templateColumns"
    | "templateRows"
  > {
  /**
   * The number of equal columns, CSS `grid-template-columns` as `repeat(n, minmax(0, 1fr))`: each
   * takes an equal share, and long content wraps or overflows its own column rather than widening
   * it. A whole number above 0; `templateColumns`, when given, is used over it.
   */
  columns?: number;
  /**
   * The number of equal rows, CSS `grid-template-rows` as `repeat(n, minmax(0, 1fr))`: each takes
   * an equal share, and long content wraps or overflows its own row rather than widening it. A
   * whole number above 0; `templateRows`, when given, is used over it.
   */
  rows?: number;
  /**
   * CSS `grid-template-columns` as written: any track list CSS takes, `minmax()`,
   * `repeat(auto-fill, …)` / `repeat(auto-fit, …)`, named lines, or `subgrid`. Used over `columns`.
   * A value with `;`, `{` or `}` in it is no value of one property and is left out.
   */
  templateColumns?: string;
  /**
   * CSS `grid-template-rows` as written: any track list CSS takes, `minmax()`, `repeat(auto-fill,
   * …)` / `repeat(auto-fit, …)`, named lines, or `subgrid`. Used over `rows`. A value with `;`, `{`
   * or `}` in it is no value of one property and is left out.
   */
  templateRows?: string;
  /**
   * The named areas, CSS `grid-template-areas` as written: one quoted string a row (`'"head head"
   * "nav main"'`), `.` for a cell of none; a `GridItem`'s `area` places it in one. A value with
   * `;`, `{` or `}` in it is left out.
   */
  templateAreas?: string;
  /**
   * How the items not placed are placed, CSS `grid-auto-flow`: filling each `row` or each `column`
   * in turn, and with `dense` filling earlier holes with later items. `dense` draws items in an
   * order other than the page's, which a keyboard and a screen reader still follow (WCAG 1.3.2,
   * 2.4.3): use it only where that order means nothing. Unset: `row`.
   */
  autoFlow?: "row" | "column" | "dense" | "row dense" | "column dense";
  /**
   * The size of each column the template does not make, CSS `grid-auto-columns` as written: `auto`,
   * `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset: `auto`.
   */
  autoColumns?: string;
  /**
   * The size of each row the template does not make, CSS `grid-auto-rows` as written: `auto`,
   * `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset: `auto`.
   */
  autoRows?: string;
  /** The `gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`). */
  gap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The `row-gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`). Over
   * `gap` for the rows.
   */
  rowGap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The `column-gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`). Over
   * `gap` for the columns.
   */
  columnGap?: 0 | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24;
  /**
   * The room between its edges and its items, CSS `padding-inline`: a step of the spacing scale for
   * both sides, or two for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   */
  paddingInline?: SpacingInset;
  /**
   * The room between its edges and its items, CSS `padding-block`: a step of the spacing scale for
   * both sides, or two for its top and its bottom (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   */
  paddingBlock?: SpacingInset;
  /**
   * Where each item sits in its area along the inline axis (a row), CSS `justify-items`; a
   * `GridItem`'s `justifySelf` overrides it. `start` / `end` follow the writing direction. Unset:
   * `normal` (stretched).
   */
  justifyItems?:
    | "normal"
    | "stretch"
    | "start"
    | "end"
    | "center"
    | "self-start"
    | "self-end"
    | "baseline"
    | "first baseline"
    | "last baseline";
  /**
   * Where each item sits in its area along the block axis (a column), CSS `align-items`; a
   * `GridItem`'s `alignSelf` overrides it. Unset: `normal` (stretched).
   */
  alignItems?:
    | "normal"
    | "stretch"
    | "start"
    | "end"
    | "center"
    | "self-start"
    | "self-end"
    | "baseline"
    | "first baseline"
    | "last baseline";
  /**
   * Where the columns sit, and how they share the free space, when they are narrower than the grid,
   * CSS `justify-content`: `stretch` grows the `auto` columns. Unset: `normal` (packed at the
   * start).
   */
  justifyContent?:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "stretch"
    | "space-between"
    | "space-around"
    | "space-evenly";
  /**
   * Where the rows sit, and how they share the free space, when they are shorter than the grid, CSS
   * `align-content`: `stretch` grows the `auto` rows. Unset: `normal` (packed at the start).
   */
  alignContent?:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "stretch"
    | "space-between"
    | "space-around"
    | "space-evenly";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768, `lg`
   * 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it leaves unset
   * comes from the next smaller one, then from the component's own props. It may set the columns
   * and their template, `templateRows`, the gaps, the paddings, `justifyItems`, `alignItems` and
   * `justifyContent`.
   */
  at?: GridAt;
  /**
   * Whether it lays out inline with the text around it, CSS `display: inline-grid`, rather than as
   * a block (`display: grid`).
   */
  inline?: boolean;
  /** Items to lay out in the grid's rows and columns. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Lays its children out in rows and columns, as a grid container. */
export const Grid = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, GridProps>(function Grid(
    {
      columns,
      rows,
      templateColumns,
      templateRows,
      templateAreas,
      autoFlow,
      autoColumns,
      autoRows,
      gap,
      rowGap,
      columnGap,
      paddingInline,
      paddingBlock,
      justifyItems,
      alignItems,
      justifyContent,
      alignContent,
      at,
      inline = false,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const gridTemplateColumnsStyle = atTracks(at, "columns", templateColumns, columns);
    const gridTemplateRowsStyle = atTracks(at, "rows", templateRows, rows);
    const gridTemplateAreasStyle = cssValue(templateAreas);
    const gridAutoColumnsStyle = cssValue(autoColumns);
    const gridAutoRowsStyle = cssValue(autoRows);
    const paddingInlineStyle = atInset(at, "paddingInline", paddingInline);
    const paddingBlockStyle = atInset(at, "paddingBlock", paddingBlock);
    const rowGapStyle = atGap(at, "rowGap", rowGap, gap);
    const columnGapStyle = atGap(at, "columnGap", columnGap, gap);
    const justifyItemsStyle = atValue(at, "justifyItems", justifyItems, "normal");
    const alignItemsStyle = atValue(at, "alignItems", alignItems, "normal");
    const justifyContentStyle = atValue(at, "justifyContent", justifyContent, "normal");
    const elementProps = {
      ...semanticPart("grid", "root"),
      ...rest,
      "data-at": atSizes(at),
      "data-auto-flow": autoFlow,
      "data-gap": gap,
      "data-row-gap": rowGap,
      "data-column-gap": columnGap,
      "data-justify-items": justifyItems,
      "data-align-items": alignItems,
      "data-justify-content": justifyContent,
      "data-align-content": alignContent,
      "data-inline": inline ? "" : undefined,
      style: {
        ...style,
        ...(gridTemplateColumnsStyle === undefined
          ? {}
          : { gridTemplateColumns: gridTemplateColumnsStyle }),
        ...(gridTemplateRowsStyle === undefined ? {} : { gridTemplateRows: gridTemplateRowsStyle }),
        ...(gridTemplateAreasStyle === undefined
          ? {}
          : { gridTemplateAreas: gridTemplateAreasStyle }),
        ...(gridAutoColumnsStyle === undefined ? {} : { gridAutoColumns: gridAutoColumnsStyle }),
        ...(gridAutoRowsStyle === undefined ? {} : { gridAutoRows: gridAutoRowsStyle }),
        ...(paddingInlineStyle === undefined ? {} : { paddingInline: paddingInlineStyle }),
        ...(paddingBlockStyle === undefined ? {} : { paddingBlock: paddingBlockStyle }),
        ...(rowGapStyle === undefined ? {} : { rowGap: rowGapStyle }),
        ...(columnGapStyle === undefined ? {} : { columnGap: columnGapStyle }),
        ...(justifyItemsStyle === undefined ? {} : { justifyItems: justifyItemsStyle }),
        ...(alignItemsStyle === undefined ? {} : { alignItems: alignItemsStyle }),
        ...(justifyContentStyle === undefined ? {} : { justifyContent: justifyContentStyle }),
      },
      className: cn(
        "wui-grid",
        (columns != null || templateColumns != null) && "wui-grid--columns",
        (rows != null || templateRows != null) && "wui-grid--rows",
        className,
      ),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "Grid" },
);
