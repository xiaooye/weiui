import { blueprint, prop } from "../format";

export const card = blueprint({
  name: "Card",
  parts: {
    Card: {
      tag: "div",
      class: ["wui-card"],
      variants: {
        variant: { elevated: "", outlined: "wui-card--outlined", filled: "wui-card--filled" },
      },
      defaultVariants: { variant: "elevated" },
      data: { variant: prop("variant") },
    },
    CardHeader: { tag: "div", class: ["wui-card__header"] },
    CardContent: { tag: "div", class: ["wui-card__content"] },
    CardFooter: { tag: "div", class: ["wui-card__footer"] },
  },
});
