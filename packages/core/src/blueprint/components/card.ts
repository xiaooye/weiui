import { blueprint, defined, el, eq, prop, slot, slotted, when } from "../format";

export const card = blueprint({
  name: "Card",
  parts: {
    Card: {
      variantDescriptions: {
        variant:
          "Surface treatment of the card: elevated, outlined, filled, or `flat` (the raised surface with no line and no shadow, padded itself: its parts add none).",
      },
      childrenDescription:
        "CardHeader, CardContent, CardFooter or other content of the card. A picture at its top or its end reaches its edges and has its corners.",
      description:
        "Content that belongs together, on a surface of its own. What is given as its `picture` fills it, behind all the rest: not with `asChild`.",
      tag: "div",
      class: [
        "wui-card",
        { class: "wui-card--tinted", when: defined(prop("tint")) },
        { class: "wui-card--dark", when: eq(prop("scheme"), "dark") },
        // The theme's own class: what is in it has the dark half of the theme.
        { class: "dark", when: eq(prop("scheme"), "dark") },
        { class: "wui-card--pictured", when: slotted("picture") },
        { class: "wui-card--flush", when: prop("flush") },
        "wui-p-{padding}",
      ],
      style: { "--wui-card-tint": prop("tint") },
      variants: {
        variant: {
          elevated: "",
          outlined: "wui-card--outlined",
          filled: "wui-card--filled",
          flat: "wui-card--flat",
        },
      },
      defaultVariants: { variant: "elevated" },
      props: {
        tint: {
          type: "string",
          description:
            "A color that shines over it from the corner that faces the light: a service's, a cover's.",
        },
        scheme: {
          type: { oneOf: ["dark"] },
          description:
            "`dark`: a card that is dark on a light page as well, for what is shown by its own light.",
        },
        padding: {
          type: { oneOf: ["none", 1, 2, 3, 4, 5, 6, 8] },
          description:
            "The room between its edges and what it holds: a step of the spacing scale, or `none` for content that brings its own. Unlike `flush`, it does not cut what it holds.",
        },
        flush: {
          type: "boolean",
          description:
            "What it holds reaches its edges and is cut by its corners, such as a map or a frame. The card has no padding then.",
        },
      },
      data: { variant: prop("variant") },
      asChild: true,
      // The `picture` fills it, behind all of its content.
      children: [
        when(slotted("picture"), [
          el("div", { class: ["wui-card__picture"], children: [slot({ name: "picture" })] }),
        ]),
        slot(),
      ],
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
