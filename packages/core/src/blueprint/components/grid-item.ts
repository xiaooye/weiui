/*
 * One grid item of a grid, with the item's own placement and alignment (CSS Grid Layout, CSS Box
 * Alignment). A grid's children are its items already: a `GridItem` is needed only where one sets
 * its own. `justifySelf` and `alignSelf` are `data-*` attributes that `@weiui/css` selects; a
 * placement CSS writes freely (`"1 / -1"`, an area's name) is an inline style of `grid-column` /
 * `grid-row`, from Core (`atLine`), which keeps it to one value of one declaration.
 */
import { blueprint, core, prop } from "../format";
import { atAttrs, atProp, atWord, gridSelfAlignment } from "./shared";

const line = (axis: "column" | "row", property: string, span: string) =>
  `Where it is placed among the ${axis}s, CSS \`${property}\` as written: a line, a span, or both (\`"2"\`, \`"span 2"\`, \`"1 / -1"\` for every ${axis}, \`"2 / span 3"\`). Used over \`${span}\`. A value with \`;\`, \`{\` or \`}\` in it is left out.`;

const span = (axis: "column" | "row", property: string, over: string) =>
  `How many ${axis}s it spans from where it is placed, CSS \`${property}\` as \`span n\`: a whole number above 0. Not used while \`${over}\` is given.`;

export const gridItem = blueprint({
  name: "GridItem",
  parts: {
    GridItem: {
      childrenDescription: "Content placed in this grid cell or spanned grid area.",
      description: "One item of a grid, with its own placement and alignment.",
      tag: "div",
      class: ["wui-grid__item"],
      props: {
        column: { type: "string", description: line("column", "grid-column", "columnSpan") },
        row: { type: "string", description: line("row", "grid-row", "rowSpan") },
        columnSpan: { type: "number", description: span("column", "grid-column", "column") },
        rowSpan: { type: "number", description: span("row", "grid-row", "row") },
        area: {
          type: "string",
          description:
            'The named area it fills, CSS `grid-area` with one of its grid\'s `templateAreas` names (`"main"`). Written as `grid-column` and `grid-row` set to the name, the same lines; while it is given, `column`, `row` and their spans are not used. A value with `;`, `{` or `}` in it is left out.',
        },
        justifySelf: {
          type: { oneOf: [...gridSelfAlignment] },
          description:
            "Where it sits in its area along the inline axis (a row), CSS `justify-self`, over its grid's `justifyItems`; `start` / `end` follow the writing direction. Unset: `auto` (the grid's).",
        },
        alignSelf: {
          type: { oneOf: [...gridSelfAlignment] },
          description:
            "Where it sits in its area along the block axis (a column), CSS `align-self`, over its grid's `alignItems`. Unset: `auto` (the grid's).",
        },
        ...atProp("GridItemAt", "all of its props but `area`"),
      },
      attrs: {
        ...atAttrs,
        "data-justify-self": prop("justifySelf"),
        "data-align-self": prop("alignSelf"),
      },
      style: {
        "grid-column": core(
          "atLine",
          prop("at"),
          "column",
          prop("column"),
          prop("columnSpan"),
          prop("area"),
        ),
        "grid-row": core("atLine", prop("at"), "row", prop("row"), prop("rowSpan"), prop("area")),
        "justify-self": atWord("justifySelf", "auto"),
        "align-self": atWord("alignSelf", "auto"),
      },
    },
  },
});
