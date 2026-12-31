/*
 * A shelf of covers in sections, of which only those near the view are on the page. The heading of a
 * section stays at the top of the view for as long as its covers show.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  context,
  defined,
  each,
  el,
  element,
  emit,
  from,
  get,
  icon,
  item,
  type Node,
  omit,
  service,
  slot,
  text,
  when,
} from "../format";

const row = item("row");
const section = get(row, "section");
const words: readonly Node[] = [
  text(get(section, "title")),
  " ",
  el("span", { class: ["wui-shelf__count"], children: [text(call("getCount", section))] }),
];

export const shelf = blueprint({
  name: "Shelf",
  controller: "Shelf",
  exposes: ["scrollToKey"],
  options: {
    sections: asProp({ required: true }),
    folds: asModel(),
    minItemWidth: asProp(),
    maxLanes: asProp(),
    lanes: asProp(),
    gap: asProp(),
    estimateSize: asProp(),
    overscan: asProp(),
    current: asProp(),
    label: asProp(),
    locale: omit("the runtime's provider says it"),
    onReachEnd: from(emit("reachEnd")),
    area: from(context("ScrollArea")),
    direction: from(service("readDirection")),
  },
  parts: {
    Shelf: {
      childrenDescription: "One entry, for its `id`: a PosterCard, any other of one height.",
      description:
        "Covers in as many columns as fit, in sections that fold: hundreds or thousands of them, of which only those near the view are on the page. It stands in a ScrollArea.",
      tag: "div",
      part: "root",
      class: ["wui-virtual-list"],
      events: ["reachEnd"],
      props: {
        headingLevel: {
          type: { oneOf: [2, 3, 4, 5, 6] },
          default: 2,
          description: "The level of the sections' headings in the page's outline.",
        },
      },
      effects: [
        { while: true, beforePaint: true, run: call("observe", element("self")) },
        { follows: call("getRevision"), beforePaint: true, run: call("rendered") },
      ],
      children: [
        each(
          call("getRows"),
          "row",
          [
            el("div", {
              part: "item",
              args: [row],
              class: ["wui-virtual-list__item"],
              children: [
                el("div", {
                  part: "row",
                  class: ["wui-virtual-list__row"],
                  children: [
                    when(
                      defined(get(row, "id")),
                      [slot({ scope: { id: call("getId", row) } })],
                      [
                        el("h{headingLevel}", {
                          class: ["wui-shelf__heading"],
                          children: [
                            when(
                              get(section, "collapsible"),
                              [
                                el("button", {
                                  part: "trigger",
                                  args: [section],
                                  class: ["wui-shelf__trigger"],
                                  children: [
                                    ...words,
                                    el("span", {
                                      class: ["wui-shelf__icon"],
                                      attrs: { "aria-hidden": "true" },
                                      children: [icon("chevron-down")],
                                    }),
                                  ],
                                }),
                              ],
                              [...words],
                            ),
                          ],
                        }),
                      ],
                    ),
                  ],
                }),
              ],
            }),
          ],
          get(row, "key"),
        ),
      ],
    },
  },
});
