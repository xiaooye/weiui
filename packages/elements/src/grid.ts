// Generated from packages/core/src/blueprint/components/grid.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated b062c18f51d89090
import {
  atGap,
  atInset,
  atSizes,
  atTracks,
  atValue,
  cssValue,
  type GridAt,
  type SpacingInset,
} from "@weiui/core";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Grid's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "grid",
  k: [],
  p: {
    columns: [4],
    rows: [4],
    templateColumns: [2],
    templateRows: [2],
    templateAreas: [2],
    autoFlow: [2],
    autoColumns: [2],
    autoRows: [2],
    gap: [4],
    rowGap: [4],
    columnGap: [4],
    paddingInline: [12],
    paddingBlock: [12],
    justifyItems: [2],
    alignItems: [2],
    justifyContent: [2],
    alignContent: [2],
    at: [16],
    inline: [1],
  },
  r: (node: HTMLElement, host: WuiGridElement) => {
    put(
      node,
      [
        "wui-grid",
        host.columns !== undefined || host.templateColumns !== undefined
          ? "wui-grid--columns"
          : undefined,
        host.rows !== undefined || host.templateRows !== undefined ? "wui-grid--rows" : undefined,
      ],
      {
        "data-wui-component": "grid",
        "data-part": "root",
        "data-at": atSizes(host.at),
        "data-auto-flow": host.autoFlow,
        "data-gap": host.gap,
        "data-row-gap": host.rowGap,
        "data-column-gap": host.columnGap,
        "data-justify-items": host.justifyItems,
        "data-align-items": host.alignItems,
        "data-justify-content": host.justifyContent,
        "data-align-content": host.alignContent,
        "data-inline": host.inline ? "" : undefined,
      },
      {},
      {
        "grid-template-columns": atTracks(host.at, "columns", host.templateColumns, host.columns),
        "grid-template-rows": atTracks(host.at, "rows", host.templateRows, host.rows),
        "grid-template-areas": cssValue(host.templateAreas),
        "grid-auto-columns": cssValue(host.autoColumns),
        "grid-auto-rows": cssValue(host.autoRows),
        "padding-inline": atInset(host.at, "paddingInline", host.paddingInline),
        "padding-block": atInset(host.at, "paddingBlock", host.paddingBlock),
        "row-gap": atGap(host.at, "rowGap", host.rowGap, host.gap),
        "column-gap": atGap(host.at, "columnGap", host.columnGap, host.gap),
        "justify-items": atValue(host.at, "justifyItems", host.justifyItems, "normal"),
        "align-items": atValue(host.at, "alignItems", host.alignItems, "normal"),
        "justify-content": atValue(host.at, "justifyContent", host.justifyContent, "normal"),
      },
    );
  },
};

/**
 * `<wui-grid>`: Grid. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiGridElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * The number of equal columns, CSS `grid-template-columns` as `repeat(n, minmax(0, 1fr))`: each
   * takes an equal share, and long content wraps or overflows its own column rather than widening
   * it. A whole number above 0; `templateColumns`, when given, is used over it. The `columns`
   * attribute.
   */
  declare columns: number | undefined;

  /**
   * The number of equal rows, CSS `grid-template-rows` as `repeat(n, minmax(0, 1fr))`: each takes
   * an equal share, and long content wraps or overflows its own row rather than widening it. A
   * whole number above 0; `templateRows`, when given, is used over it. The `rows` attribute.
   */
  declare rows: number | undefined;

  /**
   * CSS `grid-template-columns` as written: any track list CSS takes, `minmax()`,
   * `repeat(auto-fill, …)` / `repeat(auto-fit, …)`, named lines, or `subgrid`. Used over
   * `columns`. A value with `;`, `{` or `}` in it is no value of one property and is left out.
   * The `template-columns` attribute.
   */
  declare templateColumns: string | undefined;

  /**
   * CSS `grid-template-rows` as written: any track list CSS takes, `minmax()`, `repeat(auto-fill,
   * …)` / `repeat(auto-fit, …)`, named lines, or `subgrid`. Used over `rows`. A value with `;`,
   * `{` or `}` in it is no value of one property and is left out. The `template-rows` attribute.
   */
  declare templateRows: string | undefined;

  /**
   * The named areas, CSS `grid-template-areas` as written: one quoted string a row (`'"head head"
   * "nav main"'`), `.` for a cell of none; a `GridItem`'s `area` places it in one. A value with
   * `;`, `{` or `}` in it is left out. The `template-areas` attribute.
   */
  declare templateAreas: string | undefined;

  /**
   * How the items not placed are placed, CSS `grid-auto-flow`: filling each `row` or each
   * `column` in turn, and with `dense` filling earlier holes with later items. `dense` draws
   * items in an order other than the page's, which a keyboard and a screen reader still follow
   * (WCAG 1.3.2, 2.4.3): use it only where that order means nothing. Unset: `row`. The
   * `auto-flow` attribute.
   */
  declare autoFlow: "row" | "column" | "dense" | "row dense" | "column dense" | undefined;

  /**
   * The size of each column the template does not make, CSS `grid-auto-columns` as written:
   * `auto`, `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset:
   * `auto`. The `auto-columns` attribute.
   */
  declare autoColumns: string | undefined;

  /**
   * The size of each row the template does not make, CSS `grid-auto-rows` as written: `auto`,
   * `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset: `auto`.
   * The `auto-rows` attribute.
   */
  declare autoRows: string | undefined;

  /**
   * The `gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`). The `gap`
   * attribute.
   */
  declare gap:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The `row-gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`). Over
   * `gap` for the rows. The `row-gap` attribute.
   */
  declare rowGap:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The `column-gap` between its tracks: a step of the spacing scale (`--wui-spacing-<step>`).
   * Over `gap` for the columns. The `column-gap` attribute.
   */
  declare columnGap:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The room between its edges and its items, CSS `padding-inline`: a step of the spacing scale
   * for both sides, or two for its start and its end (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   * The `padding-inline` attribute.
   */
  declare paddingInline: SpacingInset | undefined;

  /**
   * The room between its edges and its items, CSS `padding-block`: a step of the spacing scale
   * for both sides, or two for its top and its bottom (`[5, 2.5]`; as an attribute, `"5 2.5"`).
   * The `padding-block` attribute.
   */
  declare paddingBlock: SpacingInset | undefined;

  /**
   * Where each item sits in its area along the inline axis (a row), CSS `justify-items`; a
   * `GridItem`'s `justifySelf` overrides it. `start` / `end` follow the writing direction. Unset:
   * `normal` (stretched). The `justify-items` attribute.
   */
  declare justifyItems:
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
    | undefined;

  /**
   * Where each item sits in its area along the block axis (a column), CSS `align-items`; a
   * `GridItem`'s `alignSelf` overrides it. Unset: `normal` (stretched). The `align-items`
   * attribute.
   */
  declare alignItems:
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
    | undefined;

  /**
   * Where the columns sit, and how they share the free space, when they are narrower than the
   * grid, CSS `justify-content`: `stretch` grows the `auto` columns. Unset: `normal` (packed at
   * the start). The `justify-content` attribute.
   */
  declare justifyContent:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "stretch"
    | "space-between"
    | "space-around"
    | "space-evenly"
    | undefined;

  /**
   * Where the rows sit, and how they share the free space, when they are shorter than the grid,
   * CSS `align-content`: `stretch` grows the `auto` rows. Unset: `normal` (packed at the start).
   * The `align-content` attribute.
   */
  declare alignContent:
    | "normal"
    | "start"
    | "end"
    | "center"
    | "stretch"
    | "space-between"
    | "space-around"
    | "space-evenly"
    | undefined;

  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * the columns and their template, `templateRows`, the gaps, the paddings, `justifyItems`,
   * `alignItems` and `justifyContent`. The `at` attribute, as JSON.
   */
  declare at: GridAt | undefined;

  /**
   * Whether it lays out inline with the text around it, CSS `display: inline-grid`, rather than
   * as a block (`display: grid`). The `inline` attribute.
   */
  declare inline: boolean | undefined;
}

/** Registers `<wui-grid>`; safe to call more than once. */
export function defineGrid(): void {
  defineVisual("wui-grid", WuiGridElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-grid": WuiGridElement;
  }
}
