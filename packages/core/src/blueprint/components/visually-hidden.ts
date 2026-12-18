import { blueprint } from "../format";

export const visuallyHidden = blueprint({
  name: "VisuallyHidden",
  parts: {
    VisuallyHidden: {
      description: "Read by assistive technology, and not shown.",
      tag: "span",
      class: ["wui-sr-only"],
    },
  },
});
