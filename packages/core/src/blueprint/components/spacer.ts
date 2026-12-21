import { blueprint } from "../format";

export const spacer = blueprint({
  name: "Spacer",
  parts: {
    Spacer: {
      description: "Takes up the free space in a row or column.",
      tag: "div",
      class: ["wui-spacer"],
      attrs: { "aria-hidden": "true" },
      children: [],
    },
  },
});
