import { blueprint, prop } from "../format";

export const badge = blueprint({
  name: "Badge",
  parts: {
    Badge: {
      variantDescriptions: {
        variant: "Visual treatment of the badge: solid, soft or outlined.",
        color: "Semantic color of the badge.",
        size: "Badge height, padding and typography scale.",
      },
      childrenDescription: "Short label or count displayed by the badge.",
      tag: "span",
      class: ["wui-badge"],
      variants: {
        variant: {
          solid: "wui-badge--solid",
          soft: "wui-badge--soft",
          outline: "wui-badge--outline",
        },
        color: {
          primary: "",
          destructive: "wui-badge--destructive",
          success: "wui-badge--success",
          warning: "wui-badge--warning",
        },
        size: { sm: "wui-badge--sm", md: "", lg: "wui-badge--lg" },
      },
      defaultVariants: { variant: "solid", color: "primary", size: "md" },
      data: { variant: prop("variant"), size: prop("size") },
    },
  },
});
