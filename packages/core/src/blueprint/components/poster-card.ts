/*
 * An upright cover: a game, a film, a book. The press, the read state and the swipes are a list
 * item's. Under the picture lies a cover drawn from the title: seen without one, and while it loads.
 */
import {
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
  fallback,
  from,
  ifElse,
  listens,
  math,
  type Node,
  none,
  omit,
  or,
  prop,
  service,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";

const title: readonly Node[] = [
  el("span", {
    class: ["wui-lines"],
    style: { "--wui-lines": prop("titleLines") },
    children: [slot({ name: "title", fallback: [text(prop("title"))] })],
  }),
  when(prop("read"), [
    " ",
    el("span", { class: ["wui-sr-only"], children: [text(string("feedCard", "read"))] }),
  ]),
  when(prop("selected"), [
    " ",
    el("span", { class: ["wui-sr-only"], children: [text(string("listItem", "selected"))] }),
  ]),
];
const link = (tag: string) =>
  el(tag, {
    part: "link",
    class: ["wui-list-item__link", "wui-poster-card__title"],
    children: title,
  });
const percent = math("*", math("min", 1, math("max", 0, prop("progress"))), 100);

export const posterCard = blueprint({
  name: "PosterCard",
  controller: "FeedCard",
  typeArguments: { Action: "ListItemAction<Content>" },
  options: {
    href: asProp(),
    external: asProp({ optional: true }),
    onSelect: from(ifElse(listens("select"), emit("select"), none)),
    disabled: asProp(),
    selected: asProp(),
    current: asProp(),
    expanded: omit("a cover opens nothing below it"),
    textOpen: omit("a cover has no text to fold"),
    defaultTextOpen: omit("a cover has no text to fold"),
    onTextOpenChange: omit("a cover has no text to fold"),
    swipeStart: omit("a wall of covers is no list of rows"),
    swipeEnd: omit("a wall of covers is no list of rows"),
    direction: from(service("readDirection")),
  },
  unrendered: {
    action: "a wall of covers is no list of rows: it has no swipes",
    more: "a cover has no text to fold",
    title: "a cover is one of many: no heading",
  },
  parts: {
    PosterCard: {
      childrenDescription:
        "Quiet lines under the title, each child one of them: an author, when it is on, what is left to see.",
      description:
        "An upright cover that fills its frame, or one drawn from its title, with the title on or below it. A press anywhere on it is that of its title; one on the cover can be the `action`'s.",
      tag: "div",
      part: "root",
      class: [
        "wui-list-item",
        "wui-poster-card",
        {
          class: "wui-list-item--pressable",
          when: or(defined(prop("href")), listens("select")),
        },
        { class: "wui-list-item--current", when: prop("current") },
        { class: "wui-list-item--read", when: prop("read") },
        { class: "wui-poster-card--lift", when: prop("lift") },
        { class: "wui-poster-card--on", when: eq(prop("titleAt"), "on") },
        { class: "wui-poster-card--pictured", when: slotted("picture") },
        { class: "wui-poster-card--stills", when: slotted("stills") },
        { class: "wui-poster-card--acting", when: prop("showAction") },
      ],
      style: {
        "--wui-poster-card-ratio": prop("ratio"),
        "--wui-poster-card-title-room": prop("titleRoom"),
        "--wui-poster-card-hue": core("nameHueOf", fallback(prop("title"), "")),
      },
      props: {
        title: {
          type: "string",
          description:
            "What it is; the `title` slot can stand in for it. The drawn cover shows it.",
          hostName: "poster-card-title",
        },
        titleLines: { type: "number", default: 2, description: "The most lines the title takes." },
        titleRoom: {
          type: "number",
          description:
            "The lines kept for the title, whether it takes them: covers beside each other end level.",
        },
        showAction: {
          type: "boolean",
          description:
            "Its `action` is always seen, not only under a pointer or with the focus: a touch screen then says what a press on the cover does.",
        },
        read: {
          type: "boolean",
          description: "Whether it was opened before: its title is fainter.",
        },
        lift: { type: "boolean", description: "Its cover rises a little under a pointer." },
        titleAt: {
          type: { oneOf: ["below", "on"] },
          default: "below",
          description: "Where the title stands: below the cover, or on its lower end.",
        },
        description: { type: "string", description: "One line of small text under the title." },
        ratio: {
          type: "string | number",
          description: 'The shape of the cover, width by height. Default: "2 / 3".',
        },
        badge: { type: "string", description: "A mark at the cover's corner." },
        progress: { type: "number", description: "How far along it is, 0 to 1." },
      },
      events: ["select"],
      effects: [
        {
          while: slotted("stills"),
          run: core("watchStills", element("stills"), element("self")),
        },
        { while: prop("selected"), beforePaint: true, run: call("markSelected", element("self")) },
      ],
      children: [
        when(
          eq(call("getElement"), "a"),
          [link("a")],
          [
            when(
              eq(call("getElement"), "button"),
              [link("button")],
              [
                el("div", {
                  class: ["wui-list-item__name", "wui-poster-card__title"],
                  children: title,
                }),
              ],
            ),
          ],
        ),
        el("div", {
          class: ["wui-poster-card__drawn"],
          attrs: { "aria-hidden": "true" },
          children: [text(prop("title"))],
        }),
        when(slotted("picture"), [
          el("div", { class: ["wui-poster-card__picture"], children: [slot({ name: "picture" })] }),
        ]),
        // Swiped through by a finger, and shown one after the other as a mouse goes across.
        when(slotted("stills"), [
          el("div", {
            ref: "stills",
            class: ["wui-poster-card__stills"],
            attrs: { tabIndex: -1 },
            children: [slot({ name: "stills" })],
          }),
        ]),
        when(or(slotted("badge"), defined(prop("badge"))), [
          el("div", {
            class: ["wui-poster-card__badge"],
            children: [slot({ name: "badge", fallback: [text(prop("badge"))] })],
          }),
        ]),
        when(defined(prop("progress")), [
          el("div", {
            class: ["wui-poster-card__progress"],
            attrs: {
              role: "progressbar",
              "aria-label": string("feedCard", "progress"),
              "aria-valuenow": math("round", percent),
            },
            style: { "--wui-poster-card-progress": concat(percent, "%") },
            children: [],
          }),
        ]),
        when(slotted("action"), [
          el("div", { class: ["wui-poster-card__action"], children: [slot({ name: "action" })] }),
        ]),
        // Buttons at the cover's lower end that are always seen: stills, a trailer.
        when(slotted("controls"), [
          el("div", {
            class: ["wui-poster-card__controls"],
            children: [slot({ name: "controls" })],
          }),
        ]),
        when(slotted("aside"), [
          el("div", { class: ["wui-poster-card__aside"], children: [slot({ name: "aside" })] }),
        ]),
        when(slotted(), [el("div", { class: ["wui-poster-card__lines"], children: [slot()] })]),
        when(defined(prop("description")), [
          el("div", {
            class: ["wui-poster-card__description"],
            children: [text(prop("description"))],
          }),
        ]),
        when(slotted("trailing"), [
          el("div", {
            class: ["wui-poster-card__trailing"],
            children: [slot({ name: "trailing" })],
          }),
        ]),
      ],
    },
  },
});
