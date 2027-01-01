/*
 * One entry of a feed. Its pieces are all children of the card itself, placed by its grid, and the
 * card is the room they are laid out by: no piece is measured, and none is written twice for a
 * narrow and a wide place. The title comes first on the page, whatever is drawn before it.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  concat,
  core,
  defined,
  el,
  element,
  emit,
  eq,
  from,
  get,
  ifElse,
  listens,
  math,
  type Node,
  none,
  not,
  or,
  prop,
  service,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";
import { roomProp } from "./shared";

const words = el("span", {
  class: ["wui-feed-card__words", { class: "wui-lines", when: defined(prop("titleLines")) }],
  style: { "--wui-lines": prop("titleLines") },
  part: "title",
  args: [prop("headingLevel")],
  children: [slot({ name: "title", fallback: [text(prop("title"))] })],
});
const title: readonly Node[] = [
  words,
  when(prop("read"), [
    " ",
    el("span", { class: ["wui-sr-only"], children: [text(string("feedCard", "read"))] }),
  ]),
];
const titled = or(slotted("title"), defined(prop("title")));
const link = (tag: string) =>
  el(tag, {
    part: "link",
    class: ["wui-list-item__link", "wui-feed-card__title"],
    // Without a title a press on it still says what it does.
    children: [
      when(titled, title, [
        el("span", { class: ["wui-sr-only"], children: [text(string("feedCard", "open"))] }),
      ]),
    ],
  });

const strip = (side: "start" | "end") => {
  const action = call("getAction", side);
  return when(defined(action), [
    el("div", {
      part: "action",
      args: [side],
      class: ["wui-list-item__action"],
      children: [
        el("span", {
          class: ["wui-list-item__action-label"],
          children: [
            when(defined(get(action, "icon")), [text(get(action, "icon"))]),
            text(get(action, "label")),
          ],
        }),
      ],
    }),
  ]);
};

/** A piece of the card: there with its slot, or with the text of its prop. */
const piece = (name: string) =>
  when(or(slotted(name), defined(prop(name))), [
    el("div", {
      class: [`wui-feed-card__${name}`],
      children: [slot({ name, fallback: [text(prop(name))] })],
    }),
  ]);
const byline = or(defined(prop("author")), defined(prop("source")), defined(prop("time")));
const percent = math("*", math("min", 1, math("max", 0, prop("progress"))), 100);

export const feedCard = blueprint({
  name: "FeedCard",
  controller: "FeedCard",
  typeArguments: { Action: "ListItemAction<Content>" },
  options: {
    href: asProp(),
    external: asProp({ optional: true }),
    // Given only where the consumer listens: a card without a link is then a button.
    onSelect: from(ifElse(listens("select"), emit("select"), none)),
    disabled: asProp(),
    selected: asProp(),
    current: asProp(),
    expanded: asProp({ optional: true }),
    swipeStart: asProp(),
    swipeEnd: asProp(),
    direction: from(service("readDirection")),
    textOpen: asModel({ current: call("isTextOpen") }),
  },
  parts: {
    FeedCard: {
      childrenDescription: "More of the entry, below the rest: why it is here, a first answer.",
      description:
        "One entry of a feed: who wrote it, its title, a text that folds, its pictures or its clip, small facts and what can be done with it. A press anywhere on it is that of its title; the controls in its slots keep theirs.",
      tag: "article",
      part: "root",
      class: [
        "wui-list-item",
        "wui-feed-card",
        { class: "wui-list-item--pressable", when: not(eq(call("getElement"), "div")) },
        { class: "wui-list-item--swipeable", when: call("isSwipeable") },
        { class: "wui-list-item--read", when: prop("read") },
        { class: "wui-list-item--current", when: prop("current") },
        { class: "wui-feed-card--faced", when: slotted("avatar") },
        { class: "wui-feed-card--pictured", when: slotted("media") },
        { class: "wui-feed-card--tinted", when: defined(prop("tint")) },
        { class: "wui-feed-card--covered", when: slotted("cover") },
        { class: "wui-feed-card--flush", when: and(slotted("media"), prop("flushMedia")) },
        { class: "wui-feed-card--plain", when: prop("plain") },
      ],
      style: {
        "--wui-feed-card-ratio": prop("mediaRatio"),
        "--wui-feed-card-media": core("cssLength", prop("mediaWidth")),
        "--wui-feed-card-title-room": prop("titleRoom"),
        "--wui-feed-card-tint": prop("tint"),
        "--wui-feed-card-pad": core("spacingInset", prop("padding")),
      },
      variants: {
        density: {
          row: "wui-feed-card--row",
          tile: "wui-feed-card--tile",
          full: "wui-feed-card--full",
        },
      },
      defaultVariants: { density: "tile" },
      variantDescriptions: {
        density:
          "`row`: a dense line of a list, its picture small at the end and its buttons on the last line beside it. `tile`: a card of a wall, its picture over the words. `full`: one below the other at reading width, large, its picture whole.",
      },
      props: {
        title: {
          type: "string",
          description: "What the entry is; the `title` slot can stand in for it.",
          hostName: "feed-card-title",
        },
        titleLines: { type: "number", description: "The most lines the title takes." },
        titleRoom: {
          type: "number",
          description:
            "The lines kept for the title, whether it takes them: cards beside each other end level.",
        },
        headingLevel: {
          type: { oneOf: [1, 2, 3, 4, 5, 6] },
          description: "Has the title be a heading of this level: an entry that is open.",
        },
        plain: {
          type: "boolean",
          description:
            "Without a surface and its padding, for a `tile` or a `full` one on a paper that is there already.",
        },
        author: { type: "string", description: "Who wrote it." },
        source: { type: "string", description: "Where it is from, after the author." },
        time: { type: "string", description: "When it was written, in words." },
        text: {
          type: "string",
          description: "How it begins; the `text` slot can stand in for it.",
        },
        textLines: {
          type: "number",
          description:
            "The lines the text is folded to. A longer one gets a button that shows all of it, on the last of these lines, so that nothing moves when it comes.",
        },
        mediaRatio: {
          type: "string | number",
          description:
            'The shape kept for the `media`, width by height ("4 / 3", 1.5): its place is there before a picture is. Default: 3 / 2.',
        },
        mediaWidth: {
          type: "string | number",
          description:
            "How wide the media of a `row` is; a number is pixels. Default: 72 to 96 pixels, by the room.",
        },
        flushMedia: {
          type: "boolean",
          description: "The media of a `tile` reaches the card's edges.",
        },
        mediaLabel: {
          type: "string",
          description: 'Small text on the media: how long a clip is, "+6" for more pictures.',
        },
        progress: {
          type: "number",
          description: "How far the reader came with it, 0 to 1: a line under the media.",
        },
        facts: {
          type: "string",
          description: "Small text at its foot; the `facts` slot can stand in for it.",
        },
        ...roomProp,
        read: {
          type: "boolean",
          description: "Whether it was opened before: its title is fainter.",
        },
        tint: {
          type: "string",
          description: "A color that shines over it from its corner: its site's.",
        },
      },
      events: ["select"],
      effects: [
        { while: prop("selected"), beforePaint: true, run: call("markSelected", element("self")) },
        {
          while: and(defined(prop("textLines")), or(slotted("text"), defined(prop("text")))),
          beforePaint: true,
          run: call("observeText", element("text")),
        },
      ],
      children: [
        strip("start"),
        strip("end"),
        when(
          eq(call("getElement"), "a"),
          [link("a")],
          [
            when(
              eq(call("getElement"), "button"),
              [link("button")],
              [
                when(titled, [
                  el("div", {
                    class: ["wui-list-item__name", "wui-feed-card__title"],
                    children: title,
                  }),
                ]),
              ],
            ),
          ],
        ),
        when(slotted("avatar"), [
          el("div", { class: ["wui-feed-card__avatar"], children: [slot({ name: "avatar" })] }),
        ]),
        when(or(slotted("byline"), byline), [
          el("div", {
            class: ["wui-feed-card__byline"],
            children: [
              slot({
                name: "byline",
                fallback: [
                  when(defined(prop("author")), [
                    el("span", {
                      class: ["wui-feed-card__author"],
                      children: [text(prop("author"))],
                    }),
                  ]),
                  when(defined(prop("source")), [
                    el("span", {
                      class: ["wui-feed-card__source"],
                      children: [text(prop("source"))],
                    }),
                  ]),
                  when(defined(prop("time")), [
                    el("span", { class: ["wui-feed-card__time"], children: [text(prop("time"))] }),
                  ]),
                ],
              }),
            ],
          }),
        ]),
        when(or(slotted("text"), defined(prop("text"))), [
          el("div", {
            ref: "text",
            class: [
              "wui-feed-card__text",
              {
                class: "wui-lines",
                when: and(defined(prop("textLines")), not(call("isTextOpen"))),
              },
              {
                class: "wui-feed-card__text--cut",
                when: and(call("hasFold"), not(call("isTextOpen"))),
              },
            ],
            style: { "--wui-lines": prop("textLines") },
            children: [slot({ name: "text", fallback: [text(prop("text"))] })],
          }),
        ]),
        when(and(defined(prop("textLines")), call("hasFold")), [
          el("button", {
            part: "more",
            class: [
              "wui-feed-card__more",
              { class: "wui-feed-card__more--open", when: call("isTextOpen") },
            ],
            children: [text(call("getMoreLabel"))],
          }),
        ]),
        when(slotted("media"), [
          el("div", { class: ["wui-feed-card__media"], children: [slot({ name: "media" })] }),
        ]),
        when(and(slotted("media"), defined(prop("mediaLabel"))), [
          el("span", { class: ["wui-feed-card__label"], children: [text(prop("mediaLabel"))] }),
        ]),
        when(and(slotted("media"), defined(prop("progress"))), [
          el("div", {
            class: ["wui-feed-card__progress"],
            attrs: {
              role: "progressbar",
              "aria-label": string("feedCard", "progress"),
              "aria-valuenow": math("round", percent),
            },
            style: { "--wui-feed-card-progress": concat(percent, "%") },
            children: [],
          }),
        ]),
        piece("facts"),
        when(slotted("actions"), [
          el("div", { class: ["wui-feed-card__actions"], children: [slot({ name: "actions" })] }),
        ]),
        when(slotted(), [el("div", { class: ["wui-feed-card__content"], children: [slot()] })]),
        when(slotted("cover"), [
          el("div", { class: ["wui-feed-card__cover"], children: [slot({ name: "cover" })] }),
        ]),
      ],
    },
  },
});
