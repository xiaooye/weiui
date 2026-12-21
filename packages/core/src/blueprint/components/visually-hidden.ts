import { blueprint } from "../format";

export const visuallyHidden = blueprint({
  name: "VisuallyHidden",
  parts: {
    VisuallyHidden: {
      childrenDescription:
        "Content made visually hidden while remaining available to assistive technology.",
      description: "Read by assistive technology, and not shown.",
      tag: "span",
      class: ["wui-sr-only"],
    },
  },
});
