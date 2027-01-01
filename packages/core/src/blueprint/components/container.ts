import { blueprint, prop } from "../format";
import { paddingClass, paddingProp } from "./shared";

export const container = blueprint({
  name: "Container",
  parts: {
    Container: {
      childrenDescription: "Content constrained to the container's configured maximum width.",
      description: "Centres its content and bounds its width.",
      tag: "div",
      class: ["wui-container", paddingClass],
      props: {
        ...paddingProp,
        maxWidth: {
          type: "string",
          description: 'Its greatest inline size: any CSS length ("80ch", "1200px").',
        },
      },
      style: { "max-inline-size": prop("maxWidth") },
    },
  },
});
