import { blueprint, eq, prop } from "../format";
import { buttonSizes } from "./button";

export const buttonGroup = blueprint({
  name: "ButtonGroup",
  parts: {
    ButtonGroup: {
      childrenDescription: "Buttons arranged together and sharing the group's default size.",
      description:
        "A row of buttons that belong together: an ARIA group, not a toolbar (no arrow keys). Its buttons take its size while they have none of their own.",
      tag: "div",
      class: [
        "wui-button-group",
        { class: "wui-button-group--vertical", when: eq(prop("orientation"), "vertical") },
        { class: "wui-button-group--spaced", when: eq(prop("variant"), "spaced") },
      ],
      props: {
        orientation: {
          type: { oneOf: ["horizontal", "vertical"] },
          default: "horizontal",
          description: "Whether its buttons sit in a row or a column.",
        },
        variant: {
          type: { oneOf: ["attached", "spaced"] },
          default: "attached",
          description:
            "`attached` joins the buttons; `spaced` keeps each one's corners, with a gap.",
        },
        size: {
          type: buttonSizes,
          optional: true,
          description: "The size of each button that gives none of its own.",
        },
      },
      provides: ["size"],
      defaults: { role: "group" },
      attrs: { "data-orientation": prop("orientation"), "data-variant": prop("variant") },
    },
  },
});
