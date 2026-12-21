// Generated from packages/core/src/blueprint/components/grid-item.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 177241c9e2ee4f7c
import { gridLine } from "@weiui/core/dom";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** GridItem's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "grid-item",
  k: [],
  p: {
    column: [2],
    row: [2],
    columnSpan: [4],
    rowSpan: [4],
    area: [2],
    justifySelf: [2],
    alignSelf: [2],
  },
  r: (node: HTMLElement, host: WuiGridItemElement) => {
    put(
      node,
      ["wui-grid__item"],
      {
        "data-wui-component": "grid-item",
        "data-part": "root",
        "data-justify-self": host.justifySelf,
        "data-align-self": host.alignSelf,
      },
      {},
      {
        "grid-column": gridLine(host.column, host.columnSpan, host.area),
        "grid-row": gridLine(host.row, host.rowSpan, host.area),
      },
    );
  },
};

/**
 * `<wui-grid-item>`: GridItem. The element is its root; the element writes the component's
 * classes and attributes on it, and makes no node of its own.
 */
export class WuiGridItemElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * Where it is placed among the columns, CSS `grid-column` as written: a line, a span, or both
   * (`"2"`, `"span 2"`, `"1 / -1"` for every column, `"2 / span 3"`). Used over `columnSpan`. A
   * value with `;`, `{` or `}` in it is left out. The `column` attribute.
   */
  declare column: string | undefined;

  /**
   * Where it is placed among the rows, CSS `grid-row` as written: a line, a span, or both (`"2"`,
   * `"span 2"`, `"1 / -1"` for every row, `"2 / span 3"`). Used over `rowSpan`. A value with `;`,
   * `{` or `}` in it is left out. The `row` attribute.
   */
  declare row: string | undefined;

  /**
   * How many columns it spans from where it is placed, CSS `grid-column` as `span n`: a whole
   * number above 0. Not used while `column` is given. The `column-span` attribute.
   */
  declare columnSpan: number | undefined;

  /**
   * How many rows it spans from where it is placed, CSS `grid-row` as `span n`: a whole number
   * above 0. Not used while `row` is given. The `row-span` attribute.
   */
  declare rowSpan: number | undefined;

  /**
   * The named area it fills, CSS `grid-area` with one of its grid's `templateAreas` names
   * (`"main"`). Written as `grid-column` and `grid-row` set to the name, the same lines; while it
   * is given, `column`, `row` and their spans are not used. A value with `;`, `{` or `}` in it is
   * left out. The `area` attribute.
   */
  declare area: string | undefined;

  /**
   * Where it sits in its area along the inline axis (a row), CSS `justify-self`, over its grid's
   * `justifyItems`; `start` / `end` follow the writing direction. Unset: `auto` (the grid's). The
   * `justify-self` attribute.
   */
  declare justifySelf:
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
    | undefined;

  /**
   * Where it sits in its area along the block axis (a column), CSS `align-self`, over its grid's
   * `alignItems`. Unset: `auto` (the grid's). The `align-self` attribute.
   */
  declare alignSelf:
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
    | undefined;
}

/** Registers `<wui-grid-item>`; safe to call more than once. */
export function defineGridItem(): void {
  defineVisual("wui-grid-item", WuiGridItemElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-grid-item": WuiGridItemElement;
  }
}
