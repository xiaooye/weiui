import { blueprint, eq, prop } from "../format";

export const divider = blueprint({
  name: "Divider",
  parts: {
    Divider: {
      description: "A rule between two pieces of content.",
      tag: "hr",
      class: [
        "wui-divider",
        { class: "wui-divider--vertical", when: eq(prop("orientation"), "vertical") },
      ],
      props: {
        orientation: {
          type: { oneOf: ["horizontal", "vertical"] },
          default: "horizontal",
          description: "The axis it is drawn along.",
        },
      },
      attrs: { "aria-orientation": prop("orientation") },
      children: [],
    },
  },
});
