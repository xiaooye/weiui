// Generated from packages/core/src/blueprint/components/grid-item.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 93b50cea2617c86a
"use client";
import { atLine, atSizes, atValue, type GridItemAt, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** One item of a grid, with its own placement and alignment. */
export interface GridItemProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "alignSelf"
    | "area"
    | "asChild"
    | "at"
    | "children"
    | "column"
    | "columnSpan"
    | "justifySelf"
    | "row"
    | "rowSpan"
  > {
  /**
   * Where it is placed among the columns, CSS `grid-column` as written: a line, a span, or both
   * (`"2"`, `"span 2"`, `"1 / -1"` for every column, `"2 / span 3"`). Used over `columnSpan`. A
   * value with `;`, `{` or `}` in it is left out.
   */
  column?: string;
  /**
   * Where it is placed among the rows, CSS `grid-row` as written: a line, a span, or both (`"2"`,
   * `"span 2"`, `"1 / -1"` for every row, `"2 / span 3"`). Used over `rowSpan`. A value with `;`,
   * `{` or `}` in it is left out.
   */
  row?: string;
  /**
   * How many columns it spans from where it is placed, CSS `grid-column` as `span n`: a whole
   * number above 0. Not used while `column` is given.
   */
  columnSpan?: number;
  /**
   * How many rows it spans from where it is placed, CSS `grid-row` as `span n`: a whole number
   * above 0. Not used while `row` is given.
   */
  rowSpan?: number;
  /**
   * The named area it fills, CSS `grid-area` with one of its grid's `templateAreas` names
   * (`"main"`). Written as `grid-column` and `grid-row` set to the name, the same lines; while it
   * is given, `column`, `row` and their spans are not used. A value with `;`, `{` or `}` in it is
   * left out.
   */
  area?: string;
  /**
   * Where it sits in its area along the inline axis (a row), CSS `justify-self`, over its grid's
   * `justifyItems`; `start` / `end` follow the writing direction. Unset: `auto` (the grid's).
   */
  justifySelf?:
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
    | "last baseline";
  /**
   * Where it sits in its area along the block axis (a column), CSS `align-self`, over its grid's
   * `alignItems`. Unset: `auto` (the grid's).
   */
  alignSelf?:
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
    | "last baseline";
  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768, `lg`
   * 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it leaves unset
   * comes from the next smaller one, then from the component's own props. It may set all of its
   * props but `area`.
   */
  at?: GridItemAt;
  /** Content placed in this grid cell or spanned grid area. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** One item of a grid, with its own placement and alignment. */
export const GridItem = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, GridItemProps>(function GridItem(
    {
      column,
      row,
      columnSpan,
      rowSpan,
      area,
      justifySelf,
      alignSelf,
      at,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const gridColumnStyle = atLine(at, "column", column, columnSpan, area);
    const gridRowStyle = atLine(at, "row", row, rowSpan, area);
    const justifySelfStyle = atValue(at, "justifySelf", justifySelf, "auto");
    const alignSelfStyle = atValue(at, "alignSelf", alignSelf, "auto");
    const elementProps = {
      ...semanticPart("grid-item", "root"),
      ...rest,
      "data-at": atSizes(at),
      "data-justify-self": justifySelf,
      "data-align-self": alignSelf,
      style: {
        ...style,
        ...(gridColumnStyle === undefined ? {} : { gridColumn: gridColumnStyle }),
        ...(gridRowStyle === undefined ? {} : { gridRow: gridRowStyle }),
        ...(justifySelfStyle === undefined ? {} : { justifySelf: justifySelfStyle }),
        ...(alignSelfStyle === undefined ? {} : { alignSelf: alignSelfStyle }),
      },
      className: cn("wui-grid__item", className),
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
  { displayName: "GridItem" },
);
