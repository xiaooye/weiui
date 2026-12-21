import { blueprint, defined, el, eq, ifElse, or, prop, slot, slotted, text, when } from "../format";

export const timeline = blueprint({
  name: "Timeline",
  parts: {
    Timeline: {
      childrenDescription: "TimelineItem parts representing chronological events.",
      description: "Events in order, each a `TimelineItem`.",
      tag: "ol",
      class: ["wui-timeline"],
      props: {
        mode: {
          type: { oneOf: ["default", "alternate", "left", "right"] },
          default: "default",
          description:
            "Where the content sits: after the dots (`default`, `left`), before them (`right`), or alternating.",
        },
      },
      attrs: { "data-mode": prop("mode") },
    },
    TimelineItem: {
      childrenDescription: "Content describing the event at this point in the timeline.",
      description:
        "One event: its title, a description and a time (props or slots of those names); a `dot` slot replaces the dot.",
      tag: "li",
      class: ["wui-timeline-item"],
      props: {
        title: { type: "string", description: "Its title; the `title` slot can stand in for it." },
        description: { type: "string", description: "Text under the title." },
        time: { type: "string", description: "When it happened." },
        color: {
          type: { oneOf: ["default", "primary", "success", "warning", "destructive", "info"] },
          default: "default",
          description: "The colour of its dot.",
        },
      },
      attrs: {
        "data-color": ifElse(eq(prop("color"), "destructive"), "danger", prop("color")),
      },
      children: [
        el("div", {
          class: ["wui-timeline-item__indicator"],
          children: [
            when(
              slotted("dot"),
              [
                el("div", {
                  class: ["wui-timeline-item__dot", "wui-timeline-item__dot--custom"],
                  children: [slot({ name: "dot" })],
                }),
              ],
              [el("div", { class: ["wui-timeline-item__dot"], children: [] })],
            ),
            el("div", {
              class: ["wui-timeline-item__line"],
              attrs: { "aria-hidden": "true" },
              children: [],
            }),
          ],
        }),
        el("div", {
          class: ["wui-timeline-item__content"],
          children: [
            el("div", {
              class: ["wui-timeline-item__title"],
              children: [slot({ name: "title", fallback: [text(prop("title"))] })],
            }),
            when(or(slotted("description"), defined(prop("description"))), [
              el("div", {
                class: ["wui-timeline-item__description"],
                children: [slot({ name: "description", fallback: [text(prop("description"))] })],
              }),
            ]),
            when(or(slotted("time"), defined(prop("time"))), [
              el("div", {
                class: ["wui-timeline-item__time"],
                children: [slot({ name: "time", fallback: [text(prop("time"))] })],
              }),
            ]),
            slot(),
          ],
        }),
      ],
    },
  },
});
