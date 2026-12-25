/*
 * A list of items, one above another. The items share its columns, so that what stands at their
 * ends stands on one line; it says once how much room each takes. For hundreds of them, a
 * VirtualList is the list instead.
 */
import { blueprint, prop } from "../format";
import { listDensities } from "./list-item";

export const list = blueprint({
  name: "List",
  parts: {
    List: {
      childrenDescription: "ListItem parts, each alone or in the context trigger of its menu.",
      description:
        "Items one above another, their ends lined up, a thin line between rows. Give it a name.",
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
      provides: ["density"],
      defaults: { role: "list", "aria-label": prop("label") },
    },
  },
});
