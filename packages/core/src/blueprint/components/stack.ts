/*
 * A stack: a flex container (CSS Flexible Box Layout). Each prop is one CSS property, under the
 * property's own name and with the values the specification gives it; each is written as a
 * `data-*` attribute that `@weiui/css` selects (`utilities/layout.css`), except the padding, an
 * inline style of that one property from Core (`atInset`), and what `at` sets.
 * Its children are its flex items; a `StackItem` around one sets that item's own properties.
 */
import { blueprint, eq, ifElse, none, prop } from "../format";
import {
  atAttrs,
  atProp,
  atWord,
  flexAlignContent,
  flexAlignItems,
  flexJustifyContent,
  gapStyle,
  insetProps,
  insetStyle,
  spacingSteps,
} from "./shared";

const gapStep = (property: string) =>
  `The \`${property}\` between its items: a step of the spacing scale (\`--wui-spacing-<step>\`).`;

export const stack = blueprint({
  name: "Stack",
  parts: {
    Stack: {
      childrenDescription: "Items arranged using the stack's direction and spacing.",
      description: "Lays its children out in one direction, as a flex container.",
      tag: "div",
      class: ["wui-stack", { class: "dark", when: eq(prop("tone"), "dark") }],
      props: {
        direction: {
          type: { oneOf: ["row", "row-reverse", "column", "column-reverse"] },
          default: "column",
          description:
            "The main axis, CSS `flex-direction`: `row` follows the text's inline direction (right to left in a right-to-left page). The `-reverse` values draw the children in the opposite order to the page's, which a keyboard and a screen reader still follow (WCAG 1.3.2, 2.4.3): reverse only where that order means nothing.",
        },
        wrap: {
          type: { oneOf: ["nowrap", "wrap", "wrap-reverse"] },
          default: "nowrap",
          description:
            "Whether its items wrap onto more lines, CSS `flex-wrap`: `wrap-reverse` stacks the lines in the opposite order.",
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
        justifyContent: {
          type: { oneOf: [...flexJustifyContent] },
          description:
            "How the free space on the main axis is shared out, CSS `justify-content`. Unset: `normal` (packed at the start).",
        },
        alignItems: {
          type: { oneOf: [...flexAlignItems] },
          description:
            "Where its items sit on the cross axis, CSS `align-items`; a `StackItem`'s `alignSelf` overrides it. Unset: `normal` (stretched).",
        },
        alignContent: {
          type: { oneOf: [...flexAlignContent] },
          description:
            "How its lines share the free space on the cross axis, CSS `align-content`: only once the items wrap (`wrap`). Unset: `normal`.",
        },
        ...atProp(
          "StackAt",
          "`direction`, `wrap`, the gaps, the paddings, `alignItems` and `justifyContent`",
        ),
        inline: {
          type: "boolean",
          description:
            "Whether it lays out inline with the text around it, CSS `display: inline-flex`, rather than as a block (`display: flex`).",
        },
        tone: {
          type: { oneOf: ["dark"] },
          description:
            "`dark` has what it holds in the dark theme, whatever the page's: controls over a picture.",
        },
      },
      attrs: {
        ...atAttrs,
        "data-direction": prop("direction"),
        "data-wrap": prop("wrap"),
        "data-gap": prop("gap"),
        "data-row-gap": prop("rowGap"),
        "data-column-gap": prop("columnGap"),
        "data-justify-content": prop("justifyContent"),
        "data-align-items": prop("alignItems"),
        "data-align-content": prop("alignContent"),
        "data-inline": ifElse(prop("inline"), "", none),
      },
      style: {
        ...insetStyle,
        ...gapStyle,
        "flex-direction": atWord("direction", "column"),
        "flex-wrap": atWord("wrap", "nowrap"),
        "align-items": atWord("alignItems", "normal"),
        "justify-content": atWord("justifyContent", "normal"),
      },
    },
  },
});
