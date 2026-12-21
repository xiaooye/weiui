import { blueprint } from "../format";

export const heading = blueprint({
  name: "Heading",
  parts: {
    Heading: {
      childrenDescription: "Text or inline content of the heading.",
      description: "A heading of a given level, `h1` to `h6`.",
      tag: "h{level}",
      class: ["wui-heading", "wui-heading--{level}"],
      props: {
        level: {
          type: { oneOf: [1, 2, 3, 4, 5, 6] },
          default: 2,
          description: "Its level in the page's outline.",
        },
      },
    },
  },
});
