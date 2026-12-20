import { blueprint, prop } from "../format";

export const aspectRatio = blueprint({
  name: "AspectRatio",
  parts: {
    AspectRatio: {
      childrenDescription: "Media or other content constrained to the specified aspect ratio.",
      description: "Holds its content to one ratio of width to height.",
      tag: "div",
      class: ["wui-aspect-ratio"],
      props: {
        ratio: {
          type: "number",
          default: 16 / 9,
          description: "The ratio, width over height.",
        },
      },
      style: { "aspect-ratio": prop("ratio") },
    },
  },
});
