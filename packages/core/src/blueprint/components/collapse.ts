/*
 * What opens within a page: closed, it takes no room; open, what stands below it has moved on. The
 * stylesheet does the moving, so nothing moves as the page is first drawn, and nothing at all for a
 * reader who asks for less motion. What it holds is there from its first opening on: closed again it
 * keeps its state, out of reach of the keyboard and a screen reader.
 */
import {
  and,
  blueprint,
  core,
  el,
  element,
  ifElse,
  none,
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
        discard: {
          type: "boolean",
          description:
            "Takes it off the page once it has closed, itself and what it holds: a Stack keeps no gap for it then. Default: it stays, with its state.",
        },
        maxAnimated: {
          type: "number",
          default: 240,
          description:
            "The tallest content it moves for, in pixels: taller, it opens and closes at once, since more of the page would move than an eye can follow.",
        },
      },
      data: { state: ifElse(prop("open"), "open", "closed") },
      // One put on the page to open comes in; the page's first drawing moves nothing.
      attrs: {
        inert: ifElse(prop("open"), none, true),
        "data-drawn": ifElse(own("drawn"), "", none),
      },
      // Discarded, it is off the page while closed, but for its way out.
      when: or(not(prop("discard")), prop("open"), own("opened")),
      own: { opened: prop("open"), drawn: false },
      effects: [
        {
          follows: prop("open"),
          beforePaint: true,
          run: core("settleCollapse", element("self"), prop("maxAnimated")),
        },
        { rises: prop("open"), run: setOwn("opened", true) },
        { while: true, run: setOwn("drawn", true) },
        {
          while: and(prop("discard"), own("opened"), not(prop("open"))),
          run: core("afterExit", element("self"), setOwn("opened", false)),
        },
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
