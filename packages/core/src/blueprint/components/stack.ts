import { blueprint, concat, prop } from "../format";

export const stack = blueprint({
  name: "Stack",
  parts: {
    Stack: {
      tag: "div",
      class: ["wui-stack"],
      variants: {
        direction: { column: "", row: "wui-stack--row" },
        wrap: { true: "wui-stack--wrap", false: "" },
      },
      defaultVariants: { direction: "column", wrap: false },
      props: {
        gap: {
          type: "number",
          description: "The gap between children: a spacing token step (0–8).",
        },
      },
      style: { gap: concat("var(--wui-spacing-", prop("gap"), ")") },
    },
  },
});
