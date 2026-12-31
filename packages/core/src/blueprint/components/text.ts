import { blueprint, defined, eq, not, prop } from "../format";
import {
  linesClass,
  linesProp,
  linesStyle,
  roomProp,
  roomStyle,
  settingClasses,
  settingProps,
} from "./shared";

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
        "wui-text--leading-{leading}",
        { class: "wui-text--numeric", when: prop("numeric") },
        { class: "wui-text--strike", when: prop("strike") },
        { class: "wui-text--turn", when: defined(prop("focus")) },
        { class: "wui-text--waiting", when: eq(prop("focus"), false) },
        linesClass,
        ...settingClasses,
      ],
      style: { ...linesStyle, ...roomStyle },
      props: {
        size: {
          type: { oneOf: ["xs", "sm", "base", "lg", "xl", "2xl", "4xl"] },
          default: "base",
          description: "Its size on the type scale.",
        },
        color: {
          type: { oneOf: ["foreground", "muted", "primary", "destructive", "success", "warning"] },
          default: "foreground",
          description: "Its colour token.",
        },
        weight: {
          type: { oneOf: ["regular", "medium", "semibold", "bold"] },
          description: "Its weight.",
        },
        leading: {
          type: { oneOf: ["tight", "normal", "relaxed", "loose"] },
          description: "The height of its lines. Unset: `normal`.",
        },
        numeric: {
          type: "boolean",
          description:
            "Figures of one width, so that a time or a count that changes does not move what is beside it.",
        },
        strike: {
          type: "boolean",
          description:
            "A line through it, for what no longer holds (an old price, a thing done). It is drawn, not read out: say it in words too.",
        },
        ...roomProp,
        ...linesProp,
        ...settingProps,
        focus: {
          type: "boolean",
          optional: true,
          hostName: "text-focus",
          description:
            "For a line among others that take turns (a song's lyrics): `false` draws it faint and at three quarters of its size, `true` brings it back, and it takes the room of its full size either way. Left out, it is an ordinary text.",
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
