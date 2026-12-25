/*
 * Items that belong together, under a name, on one raised surface: the settings of one thing, the
 * accounts. It is the list of its items, named by its label.
 */
import {
  blueprint,
  defined,
  el,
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

export const listGroup = blueprint({
  name: "ListGroup",
  controller: "ListGroup",
  options: { id: generatedId(), labelled: from(labelled) },
  parts: {
    ListGroup: {
      childrenDescription: "ListItem parts, each alone or in the context trigger of its menu.",
      description:
        "Items that belong together, under a name, on one raised surface. In an AppShellPane, a surface already, it draws none.",
      tag: "div",
      part: "root",
      class: ["wui-list-group"],
      props: {
        label: {
          type: "string",
          description:
            "The name over the items, theirs for a screen reader too; the `label` slot can stand in for it (a Heading).",
        },
      },
      children: [
        when(labelled, [
          el("div", {
            part: "label",
            class: ["wui-list-group__label"],
            children: [slot({ name: "label", fallback: [text(prop("label"))] })],
          }),
        ]),
        el("div", { part: "items", class: ["wui-list-group__items"], children: [slot()] }),
      ],
    },
  },
});
