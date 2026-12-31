/*
 * A list of items, one above another. The items share its columns, so that what stands at their
 * ends stands on one line; it says once how much room each takes. A reader changes its order by the
 * handles of its items. For hundreds of them, a VirtualList is the list instead.
 */
import { blueprint, core, element, emit, listens, prop, string } from "../format";
import { listDensities } from "./list-item";

export const list = blueprint({
  name: "List",
  parts: {
    List: {
      childrenDescription: "ListItem parts, each alone or in the context trigger of its menu.",
      description:
        "Items one above another, their ends lined up, a thin line between rows. Give it a name. With `onReorder` a reader moves an item by its `handle`, with a finger, a mouse or the arrow keys: it is told `from` and `to`, and you put your data in that order.",
      tag: "div",
      class: ["wui-list"],
      props: {
        density: {
          type: listDensities,
          default: "comfortable",
          description:
            "How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover beside two lines, `relaxed` for longer text beside a picture, level with its top.",
        },
        label: {
          type: "string",
          description: "What the items are, for a screen reader.",
        },
      },
      defaults: { role: "list", "aria-label": prop("label") },
      events: ["reorder"],
      effects: [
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
      provides: ["density"],
    },
  },
});
