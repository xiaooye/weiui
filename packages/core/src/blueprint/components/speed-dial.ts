/*
 * A speed dial: a menu button whose menu holds actions that fly out from it, the way `direction`
 * says. It opens on a click, or while the pointer is on it (`trigger="hover"`).
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  core,
  el,
  element,
  index,
  method,
  omit,
  prop,
  rootProp,
  slot,
  use,
} from "../format";

export const speedDial = blueprint({
  name: "SpeedDial",
  controller: "SpeedDial",
  options: {
    open: asModel({ current: call("isOpen") }),
    label: asProp(),
    direction: asProp(),
    trigger: asProp(),
    closeDelay: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    SpeedDial: {
      childrenDescription: "The SpeedDialMenu and associated action parts.",
      description: "The dial: its trigger, then its menu of the actions in its default slot.",
      tag: "div",
      part: "root",
      ref: "root",
      class: ["wui-speed-dial", "wui-speed-dial--{direction}"],
      // A hover close still waiting as the dial goes would close nothing anyone sees.
      dispose: "cancelPending",
      // A press outside the dial — its trigger and its menu are inside it — closes it; the owner is
      // asked first, and may keep it open.
      outsidePress: [],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the dial (its trigger and its menu). Call `event.preventDefault()` to keep it open.",
        },
      },
      children: [
        el("button", {
          part: "trigger",
          ref: "trigger",
          class: ["wui-speed-dial__trigger"],
          children: [slot({ name: "icon", fallback: ["+"] })],
        }),
        use("SpeedDialMenu", { children: [slot()] }),
      ],
    },
    SpeedDialMenu: {
      childrenDescription: "SpeedDialAction parts displayed when the dial is expanded.",
      description: "The menu of actions, shown while the dial is open; the dial renders it.",
      tag: "div",
      part: "menu",
      class: ["wui-speed-dial__menu"],
      when: call("isOpen"),
      // Each action's index is its place in the menu: Core finds the actions on the page itself.
      numbers: ["SpeedDialAction"],
      // In the top layer beside the trigger, on the side the actions fly out to.
      layer: {
        anchor: element("trigger"),
        sideFrom: core("speedDialMenuSide", rootProp("direction")),
        align: "center",
        dismiss: method("close"),
      },
      // Once on the page each time it opens: focus enters it when the keyboard opened the dial.
      effects: [{ while: call("isOpen"), run: call("menuShown", element("self")) }],
    },
    SpeedDialAction: {
      childrenDescription: "Custom visible content of the dial action.",
      description: "An action: a menu item named by its label, its icon in its default slot.",
      tag: "button",
      part: "action",
      class: ["wui-speed-dial__action"],
      wrap: [{ tag: "span", class: ["wui-speed-dial__action-wrap"] }],
      args: [index, prop("label")],
      props: { label: { type: "string", required: true, description: "Its name." } },
      // Its label shows as the pointer rests on it, unless the owner titles it otherwise.
      defaults: { title: prop("label") },
    },
  },
});
