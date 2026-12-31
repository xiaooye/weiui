import { blueprint, defined, not, prop } from "../format";
import { linesClass, linesProp, linesStyle, settingClasses, settingProps } from "./shared";

export const heading = blueprint({
  name: "Heading",
  parts: {
    Heading: {
      childrenDescription: "Text or inline content of the heading.",
      description: "A heading of a given level, `h1` to `h6`.",
      tag: "h{level}",
      class: [
        "wui-heading",
        { class: "wui-heading--{level}", when: not(defined(prop("size"))) },
        "wui-heading--{size}",
        linesClass,
        ...settingClasses,
      ],
      style: linesStyle,
      props: {
        level: {
          type: { oneOf: [1, 2, 3, 4, 5, 6] },
          default: 2,
          description: "Its level in the page's outline.",
        },
        size: {
          type: { oneOf: [2, 3, 4, 5, "display"] },
          description:
            "The level it looks like, where its place in the outline asks for another size. Default: its `level`. `display` is larger than any of them, for the first words of a page.",
        },
        ...linesProp,
        ...settingProps,
      },
    },
  },
});
