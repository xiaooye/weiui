/*
 * What opens within a page: closed, it takes no room; open, what stands below it has moved on. The
 * stylesheet does the moving, so nothing moves as the page is first drawn, and nothing at all for a
 * reader who asks for less motion. What it holds is there from its first opening on: closed again it
 * keeps its state, out of reach of the keyboard and a screen reader.
 */
import {
  blueprint,
  core,
  el,
  element,
  ifElse,
  not,
  or,
  own,
  prop,
  setOwn,
  slot,
  when,
} from "../format";

export const collapse = blueprint({
  name: "Collapse",
  parts: {
    Collapse: {
      childrenDescription: "What it shows while it is open.",
      description:
        "Opens and closes a part of the page in its place, what stands below moving along. The button that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.",
      tag: "div",
      class: ["wui-collapse"],
      props: {
        open: { type: "boolean", description: "Whether what it holds shows." },
        maxAnimated: {
          type: "number",
          default: 240,
          description:
            "The tallest content it moves for, in pixels: taller, it opens and closes at once, since more of the page would move than an eye can follow.",
        },
      },
      data: { state: ifElse(prop("open"), "open", "closed") },
      attrs: { inert: not(prop("open")) },
      own: { opened: prop("open") },
      effects: [
        {
          follows: prop("open"),
          beforePaint: true,
          run: core("settleCollapse", element("self"), prop("maxAnimated")),
        },
        { rises: prop("open"), run: setOwn("opened", true) },
      ],
      children: [
        el("div", {
          class: ["wui-collapse__content"],
          children: [when(or(prop("open"), own("opened")), [slot()])],
        }),
      ],
    },
  },
});
