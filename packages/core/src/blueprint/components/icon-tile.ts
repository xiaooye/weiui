/*
 * An icon on a small ground of its color. It is decoration: what it is the sign of is said beside
 * it, so a screen reader does not hear of it.
 */
import { blueprint, prop } from "../format";

export const iconTile = blueprint({
  name: "IconTile",
  parts: {
    IconTile: {
      childrenDescription: "The icon.",
      description:
        "An icon on a small ground of its color: the sign of a service, or of a group of settings.",
      tag: "span",
      class: ["wui-icon-tile"],
      variants: {
        size: { sm: "wui-icon-tile--sm", md: "", lg: "wui-icon-tile--lg" },
        shape: { box: "", round: "wui-icon-tile--round" },
        variant: { solid: "", soft: "wui-icon-tile--soft" },
      },
      defaultVariants: { size: "md", shape: "box", variant: "solid" },
      variantDescriptions: {
        size: "18, 38 or 48 pixels.",
        shape: "`round` is a circle, for a sign that says how something is.",
        variant: "`soft` is as quiet as a control, and only the icon has the color.",
      },
      props: {
        color: {
          type: "string",
          description: "The color of its ground, any CSS color. Default: the theme's accent.",
        },
      },
      style: { "--wui-icon-tile-color": prop("color") },
      defaults: { "aria-hidden": "true" },
    },
  },
});
