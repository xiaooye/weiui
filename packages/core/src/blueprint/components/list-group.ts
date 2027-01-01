/*
 * Items that belong together, under a name, on one raised surface: the settings of one thing, the
 * accounts. It is the list of its items, named by its label.
 */
import {
  blueprint,
  core,
  defined,
  el,
  element,
  from,
  generatedId,
  or,
  prop,
  slot,
  slotted,
  text,
  when,
} from "../format";

const labelled = or(slotted("label"), defined(prop("label")));
const described = or(slotted("description"), defined(prop("description")));

export const listGroup = blueprint({
  name: "ListGroup",
  controller: "ListGroup",
  options: { id: generatedId(), labelled: from(labelled), described: from(described) },
  parts: {
    ListGroup: {
      childrenDescription: "ListItem parts, each alone or in the context trigger of its menu.",
      description:
        "Items that belong together, under a name, on one raised surface: the settings of one thing, each a ListItem with its `value`, `checked`, `href` or an action in `trailing`. In an AppShellPane, a surface already, it draws none.",
      tag: "div",
      part: "root",
      class: ["wui-list-group"],
      props: {
        label: {
          type: "string",
          description:
            "The name over the items, theirs for a screen reader too; the `label` slot can stand in for it (a Heading).",
        },
        arrived: {
          type: "boolean",
          description:
            "The reader came for this group, from a link or a list of them: it is scrolled to the top of the view and its label marked for a moment, each time this turns true.",
        },
        description: {
          type: "string",
          description:
            "What is said of them, under the items: what the settings do. The `description` slot can stand in for it.",
        },
      },
      effects: [{ while: prop("arrived"), run: core("arriveAt", element("self"), "start") }],
      children: [
        when(labelled, [
          el("div", {
            part: "label",
            class: ["wui-list-group__label"],
            children: [slot({ name: "label", fallback: [text(prop("label"))] })],
          }),
        ]),
        el("div", { part: "items", class: ["wui-list-group__items"], children: [slot()] }),
        when(described, [
          el("div", {
            part: "description",
            class: ["wui-list-group__description"],
            children: [slot({ name: "description", fallback: [text(prop("description"))] })],
          }),
        ]),
      ],
    },
  },
});
