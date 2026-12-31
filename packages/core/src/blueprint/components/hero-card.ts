/*
 * The large card a page opens with. Its pieces are children of the card itself, and the card is the
 * room they are laid out by: from a phone to a wall of a screen it is the same markup.
 */
import {
  and,
  blueprint,
  concat,
  core,
  defined,
  el,
  math,
  not,
  or,
  prop,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";

const percent = math("*", math("min", 1, math("max", 0, prop("progress"))), 100);
const piece = (name: string, tag = "div") =>
  when(or(slotted(name), defined(prop(name))), [
    el(tag, {
      class: [`wui-hero-card__${name}`],
      children: [slot({ name, fallback: [text(prop(name))] })],
    }),
  ]);
const holder = (name: string) =>
  when(slotted(name), [
    el("div", { class: [`wui-hero-card__${name}`], children: [slot({ name })] }),
  ]);

export const heroCard = blueprint({
  name: "HeroCard",
  parts: {
    HeroCard: {
      childrenDescription: "More below its words, across the card: figures, a short list.",
      description:
        "The card a page opens with: a picture as its ground, a large title, a few words, how far along it is, and up to three things to do.",
      tag: "section",
      class: [
        "wui-hero-card",
        // The theme's own class: what is in it has the dark half of the theme.
        { class: "dark", when: or(slotted("picture"), defined(prop("tint"))) },
        { class: "wui-hero-card--pictured", when: slotted("picture") },
        { class: "wui-hero-card--soft", when: and(slotted("picture"), prop("soft")) },
        { class: "wui-hero-card--led", when: slotted("leading") },
        { class: "wui-hero-card--ended", when: slotted("end") },
        { class: "wui-hero-card--plain", when: not(or(slotted("picture"), defined(prop("tint")))) },
        "wui-hero-card--{size}",
      ],
      style: {
        "--wui-hero-card-tint": prop("tint"),
        "--wui-hero-card-leading": core("cssLength", prop("leadingWidth")),
      },
      props: {
        title: {
          type: "string",
          description: "Its heading; the `title` slot can stand in for it.",
          hostName: "hero-card-title",
        },
        headingLevel: {
          type: { oneOf: [1, 2, 3, 4, 5, 6] },
          default: 2,
          description: "The heading's level in the page's outline.",
        },
        eyebrow: { type: "string", description: "A few words over the title: what kind it is." },
        description: {
          type: "string",
          description: "The words under the title, three lines of them.",
        },
        progress: { type: "number", description: "How far along it is, 0 to 1." },
        progressLabel: {
          type: "string",
          description: 'How far along it is in words ("12 minutes left"), read and shown.',
        },
        size: {
          type: { oneOf: ["md", "lg"] },
          default: "lg",
          description:
            "`lg` keeps a height of its own for its picture, by the window's. `md` is as tall as its words, with `leading` beside them in a narrow card too.",
        },
        leadingWidth: {
          type: "string | number",
          description: "How wide `leading` is; a number is pixels. Default: by the card's width.",
        },
        soft: {
          type: "boolean",
          description:
            "Its picture is a ground of colour and no more: blurred, for a cover shown whole in `leading`.",
        },
        tint: { type: "string", description: "Without a picture: the color of its ground." },
      },
      children: [
        holder("picture"),
        holder("corner"),
        holder("leading"),
        // At the end of a card wide enough for it: a row of covers, figures.
        holder("end"),
        piece("eyebrow"),
        el("h{headingLevel}", {
          // Its logo stands in for the words; they are still what is read.
          class: ["wui-hero-card__title", { class: "wui-sr-only", when: slotted("logo") }],
          children: [slot({ name: "title", fallback: [text(prop("title"))] })],
        }),
        holder("logo"),
        piece("description"),
        when(defined(prop("progress")), [
          el("div", {
            class: ["wui-hero-card__progress"],
            attrs: {
              role: "progressbar",
              "aria-label": string("feedCard", "progress"),
              "aria-valuenow": math("round", percent),
              "aria-valuetext": prop("progressLabel"),
            },
            style: { "--wui-hero-card-progress": concat(percent, "%") },
            children: [text(prop("progressLabel"))],
          }),
        ]),
        holder("actions"),
        when(slotted(), [el("div", { class: ["wui-hero-card__content"], children: [slot()] })]),
      ],
    },
  },
});
