import { blueprint, eq, not, prop } from "../format";

export const textBlueprint = blueprint({
  name: "Text",
  parts: {
    Text: {
      childrenDescription: "Text and inline content rendered using the selected typography.",
      description: "Body text in one of the type scale's sizes and colours.",
      tag: "{as}",
      class: [
        "wui-text",
        "wui-text--{size}",
        "wui-text--weight-{weight}",
        { class: "wui-text--{color}", when: not(eq(prop("color"), "foreground")) },
      ],
      props: {
        size: {
          type: { oneOf: ["xs", "sm", "base", "lg", "xl"] },
          default: "base",
          description: "Its size on the type scale.",
        },
        color: {
          type: { oneOf: ["foreground", "muted", "primary", "destructive", "success"] },
          default: "foreground",
          description: "Its colour token.",
        },
        weight: {
          type: { oneOf: ["regular", "medium", "semibold", "bold"] },
          description: "Its weight.",
        },
        as: {
          type: { oneOf: ["p", "span", "div"] },
          default: "p",
          description: "The element it is.",
        },
      },
    },
  },
});
