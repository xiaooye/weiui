import { blueprint, prop } from "../format";

export const card = blueprint({
  name: "Card",
  parts: {
    Card: {
      variantDescriptions: {
        variant: "Surface treatment of the card: elevated, outlined or filled.",
      },
      childrenDescription: "CardHeader, CardContent, CardFooter or other content of the card.",
      tag: "div",
      class: ["wui-card"],
      variants: {
        variant: { elevated: "", outlined: "wui-card--outlined", filled: "wui-card--filled" },
      },
      defaultVariants: { variant: "elevated" },
      data: { variant: prop("variant") },
    },
    CardHeader: {
      childrenDescription: "Heading and supporting controls in the card header.",
      tag: "div",
      class: ["wui-card__header"],
    },
    CardContent: {
      childrenDescription: "Main content of the card.",
      tag: "div",
      class: ["wui-card__content"],
    },
    CardFooter: {
      childrenDescription: "Actions or supporting content at the bottom of the card.",
      tag: "div",
      class: ["wui-card__footer"],
    },
  },
});
