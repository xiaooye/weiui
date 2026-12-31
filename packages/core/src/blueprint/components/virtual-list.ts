/*
 * A long list in a ScrollArea, of which only the rows near the view are on the page: one under the
 * other, or in lanes, each new row in the shortest. A row is the consumer's, rendered for its index
 * and not again while it stays; the list says where it stands.
 */
import {
  asProp,
  attr,
  blueprint,
  call,
  context,
  core,
  each,
  el,
  element,
  emit,
  fallback,
  from,
  get,
  item,
  listens,
  prop,
  service,
  slot,
  string,
} from "../format";

export const virtualList = blueprint({
  name: "VirtualList",
  controller: "VirtualList",
  exposes: ["scrollToKey"],
  options: {
    count: asProp({ required: true }),
    getKey: asProp(),
    estimateSize: asProp(),
    lanes: asProp(),
    minLaneWidth: asProp(),
    maxLanes: asProp(),
    gap: asProp(),
    rowGap: asProp(),
    isHeading: asProp(),
    isWide: asProp(),
    overscan: asProp(),
    // The `label` prop, or an `aria-label` written on it.
    label: from(fallback(prop("label"), attr("aria-label"))),
    area: from(context("ScrollArea")),
    direction: from(service("readDirection")),
    onReachEnd: from(emit("reachEnd")),
  },
  parts: {
    VirtualList: {
      childrenDescription:
        "One row, for its `index`: a ListItem, a Card, any other. It is as tall as it needs to be.",
      description:
        "A list of hundreds or thousands of rows, of which only those near the view are on the page. It stands in a ScrollArea. Listened to, `reorder` lets a row be dragged by the `handle` of its ListItem.",
      tag: "div",
      part: "root",
      class: ["wui-virtual-list"],
      events: ["reachEnd", "reorder"],
      props: {
        label: { type: "string", description: "What the rows are, for a screen reader." },
      },
      effects: [
        { while: true, beforePaint: true, run: call("observe", element("self")) },
        { follows: call("getRevision"), beforePaint: true, run: call("rendered") },
        {
          while: listens("reorder"),
          run: core(
            "holdOrder",
            element("self"),
            emit("reorder", core("lastMove", element("self"))),
            string("list", "moved"),
          ),
        },
      ],
      children: [
        each(
          call("getItems"),
          "row",
          [
            el("div", {
              part: "item",
              args: [item("row")],
              class: ["wui-virtual-list__item"],
              children: [
                el("div", {
                  part: "row",
                  class: ["wui-virtual-list__row"],
                  children: [slot({ scope: { index: get(item("row"), "index") } })],
                }),
              ],
            }),
          ],
          get(item("row"), "key"),
        ),
      ],
    },
  },
});
