/*
 * One flex item of a stack, with the item's own flex properties (CSS Flexible Box Layout, CSS Box
 * Alignment). A stack's children are its items already: a `StackItem` is needed only where one sets
 * its own. `basis` and `alignSelf` are `data-*` attributes that `@weiui/css` selects; `grow` and
 * `shrink` take any number CSS does, and so are an inline style.
 */
import { blueprint, core, prop } from "../format";
import { atAttrs, atProp, atWord, flexAlignSelf, flexBasis } from "./shared";

export const stackItem = blueprint({
  name: "StackItem",
  parts: {
    StackItem: {
      childrenDescription: "Content positioned as one item within the stack.",
      description: "One item of a stack, with its own flex properties.",
      tag: "div",
      class: ["wui-stack__item"],
      props: {
        grow: {
          type: "number",
          description:
            "The share of the stack's free space it takes, CSS `flex-grow`: 0 or more (`1` beside items at 0 takes all of it). Unset: 0.",
        },
        shrink: {
          type: "number",
          description:
            "How much it gives up when the stack has too little room, CSS `flex-shrink`: 0 or more (`0` keeps its size). Unset: 1.",
        },
        basis: {
          type: { oneOf: [...flexBasis] },
          description:
            "Its size on the main axis before growing or shrinking, CSS `flex-basis`: `auto` (its own size), `content`, `max-content`, `min-content`, `fit-content`, or a step of the spacing scale (`--wui-spacing-<step>`; `0` for none). Unset: `auto`.",
        },
        alignSelf: {
          type: { oneOf: [...flexAlignSelf] },
          description:
            "Where it sits on the cross axis, CSS `align-self`, over its stack's `alignItems`. Unset: `auto` (the stack's).",
        },
        ...atProp("StackItemAt", 'all of its props, and `basis` to any CSS size (`"20rem"`)'),
      },
      attrs: { ...atAttrs, "data-basis": prop("basis"), "data-align-self": prop("alignSelf") },
      style: {
        "flex-grow": core("atNumber", prop("at"), "grow", prop("grow"), "0"),
        "flex-shrink": core("atNumber", prop("at"), "shrink", prop("shrink"), "1"),
        "flex-basis": atWord("basis", "auto"),
        "align-self": atWord("alignSelf", "auto"),
      },
    },
  },
});
