import { blueprint, concat, core, prop } from "../format";

export const grid = blueprint({
  name: "Grid",
  parts: {
    Grid: {
      description: "Lays its content out in equal columns.",
      tag: "div",
      class: ["wui-grid"],
      props: {
        columns: {
          type: "string | number",
          description:
            "The number of equal columns, or a `grid-template-columns` value as written.",
        },
        gap: {
          type: "number",
          description: "The gap between its items: a spacing token step (0–8).",
        },
      },
      style: {
        "grid-template-columns": core("gridColumns", prop("columns")),
        gap: concat("var(--wui-spacing-", prop("gap"), ")"),
      },
    },
  },
});
