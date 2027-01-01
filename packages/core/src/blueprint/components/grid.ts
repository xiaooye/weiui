/*
 * A grid: a grid container (CSS Grid Layout). Each prop is one CSS property, under the property's
 * own name and with the values the specification gives it. A keyword or a step of the spacing
 * scale is written as a `data-*` attribute that `@weiui/css` selects (`utilities/layout.css`); a
 * value CSS writes freely (a template, a track size, a count) and the padding are each an inline
 * style of that one property, from Core (`atTracks`, `cssValue`, `atInset`), which keeps it
 * to one value of one declaration.
 * Its children are its grid items; a `GridItem` around one places it and sets its own alignment.
 */
import { blueprint, core, defined, ifElse, none, or, prop } from "../format";
import {
  atAttrs,
  atProp,
  atWord,
  gapStyle,
  gridAutoFlow,
  gridContentAlignment,
  gridItemsAlignment,
  insetProps,
  insetStyle,
  spacingSteps,
} from "./shared";

const gapStep = (property: string) =>
  `The \`${property}\` between its tracks: a step of the spacing scale (\`--wui-spacing-<step>\`).`;

const count = (axis: "columns" | "rows", property: string, template: string) =>
  `The number of equal ${axis}, CSS \`${property}\` as \`repeat(n, minmax(0, 1fr))\`: each takes an equal share, and long content wraps or overflows its own ${axis === "columns" ? "column" : "row"} rather than widening it. A whole number above 0; \`${template}\`, when given, is used over it.`;

const template = (property: string, over: string) =>
  `CSS \`${property}\` as written: any track list CSS takes, \`minmax()\`, \`repeat(auto-fill, …)\` / \`repeat(auto-fit, …)\`, named lines, or \`subgrid\`. Used over \`${over}\`. A value with \`;\`, \`{\` or \`}\` in it is no value of one property and is left out.`;

export const grid = blueprint({
  name: "Grid",
  parts: {
    Grid: {
      childrenDescription: "Items to lay out in the grid's rows and columns.",
      description: "Lays its children out in rows and columns, as a grid container.",
      tag: "div",
      class: [
        "wui-grid",
        {
          class: "wui-grid--columns",
          when: or(defined(prop("columns")), defined(prop("templateColumns"))),
        },
        { class: "wui-grid--rows", when: or(defined(prop("rows")), defined(prop("templateRows"))) },
      ],
      props: {
        columns: {
          type: "number",
          description: count("columns", "grid-template-columns", "templateColumns"),
        },
        rows: { type: "number", description: count("rows", "grid-template-rows", "templateRows") },
        templateColumns: {
          type: "string",
          description: template("grid-template-columns", "columns"),
        },
        templateRows: { type: "string", description: template("grid-template-rows", "rows") },
        templateAreas: {
          type: "string",
          description:
            'The named areas, CSS `grid-template-areas` as written: one quoted string a row (`\'"head head" "nav main"\'`), `.` for a cell of none; a `GridItem`\'s `area` places it in one. A value with `;`, `{` or `}` in it is left out.',
        },
        autoFlow: {
          type: { oneOf: [...gridAutoFlow] },
          description:
            "How the items not placed are placed, CSS `grid-auto-flow`: filling each `row` or each `column` in turn, and with `dense` filling earlier holes with later items. `dense` draws items in an order other than the page's, which a keyboard and a screen reader still follow (WCAG 1.3.2, 2.4.3): use it only where that order means nothing. Unset: `row`.",
        },
        autoColumns: {
          type: "string",
          description:
            "The size of each column the template does not make, CSS `grid-auto-columns` as written: `auto`, `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset: `auto`.",
        },
        autoRows: {
          type: "string",
          description:
            "The size of each row the template does not make, CSS `grid-auto-rows` as written: `auto`, `min-content`, `max-content`, or any track size (`minmax(0, 1fr)`, `10rem`). Unset: `auto`.",
        },
        gap: { type: { oneOf: [...spacingSteps] }, description: gapStep("gap") },
        rowGap: {
          type: { oneOf: [...spacingSteps] },
          description: `${gapStep("row-gap")} Over \`gap\` for the rows.`,
        },
        columnGap: {
          type: { oneOf: [...spacingSteps] },
          description: `${gapStep("column-gap")} Over \`gap\` for the columns.`,
        },
        ...insetProps,
        justifyItems: {
          type: { oneOf: [...gridItemsAlignment] },
          description:
            "Where each item sits in its area along the inline axis (a row), CSS `justify-items`; a `GridItem`'s `justifySelf` overrides it. `start` / `end` follow the writing direction. Unset: `normal` (stretched).",
        },
        alignItems: {
          type: { oneOf: [...gridItemsAlignment] },
          description:
            "Where each item sits in its area along the block axis (a column), CSS `align-items`; a `GridItem`'s `alignSelf` overrides it. Unset: `normal` (stretched).",
        },
        justifyContent: {
          type: { oneOf: [...gridContentAlignment] },
          description:
            "Where the columns sit, and how they share the free space, when they are narrower than the grid, CSS `justify-content`: `stretch` grows the `auto` columns. Unset: `normal` (packed at the start).",
        },
        alignContent: {
          type: { oneOf: [...gridContentAlignment] },
          description:
            "Where the rows sit, and how they share the free space, when they are shorter than the grid, CSS `align-content`: `stretch` grows the `auto` rows. Unset: `normal` (packed at the start).",
        },
        ...atProp(
          "GridAt",
          "the columns and their template, `templateRows`, the gaps, the paddings, `justifyItems`, `alignItems` and `justifyContent`",
        ),
        inline: {
          type: "boolean",
          description:
            "Whether it lays out inline with the text around it, CSS `display: inline-grid`, rather than as a block (`display: grid`).",
        },
      },
      attrs: {
        ...atAttrs,
        "data-auto-flow": prop("autoFlow"),
        "data-gap": prop("gap"),
        "data-row-gap": prop("rowGap"),
        "data-column-gap": prop("columnGap"),
        "data-justify-items": prop("justifyItems"),
        "data-align-items": prop("alignItems"),
        "data-justify-content": prop("justifyContent"),
        "data-align-content": prop("alignContent"),
        "data-inline": ifElse(prop("inline"), "", none),
      },
      style: {
        "grid-template-columns": core(
          "atTracks",
          prop("at"),
          "columns",
          prop("templateColumns"),
          prop("columns"),
        ),
        "grid-template-rows": core(
          "atTracks",
          prop("at"),
          "rows",
          prop("templateRows"),
          prop("rows"),
        ),
        "grid-template-areas": core("cssValue", prop("templateAreas")),
        "grid-auto-columns": core("cssValue", prop("autoColumns")),
        "grid-auto-rows": core("cssValue", prop("autoRows")),
        ...insetStyle,
        ...gapStyle,
        "justify-items": atWord("justifyItems", "normal"),
        "align-items": atWord("alignItems", "normal"),
        "justify-content": atWord("justifyContent", "normal"),
      },
    },
  },
});
