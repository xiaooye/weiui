import {
  asModel,
  blueprint,
  call,
  defined,
  el,
  element,
  emit,
  fixed,
  icon,
  index,
  item,
  method,
  model,
  omit,
  own,
  partId,
  prop,
  slot,
  update,
  when,
} from "../format";
import { placedBy, placementProps, shortcutHint, shortcutProp } from "./shared";

/** An item's content: with a shortcut hint, its label and the hint; else as it is. */
const itemContent = when(
  defined(prop("shortcut")),
  [
    el("span", { class: ["wui-menu__label"], children: [slot()] }),
    shortcutHint("wui-menu__shortcut"),
  ],
  [slot()],
);

const disabled = {
  type: "boolean",
  description: "Out of reach: the arrows pass over it, and it cannot be chosen.",
} as const;

export const menu = blueprint({
  name: "Menu",
  controller: "Menu",
  options: {
    loop: omit("The arrows wrap, the default."),
    // Open or closed: its own, or held by its owner (`v-model:open`, `open` / `onOpenChange`).
    open: asModel({ current: call("isOpen") }),
    // Focus follows the highlighted item, so the first one takes it as the menu opens.
    highlightOnOpen: fixed("first", "Focus follows the highlight: the first item takes it."),
    // A press outside the content, the trigger's included, closes it; a click only opens it.
    triggerAction: fixed("open", "A press on the trigger of an open menu is a press outside it."),
    closedContent: fixed("unmounted", "The content is rendered only while open."),
  },
  parts: {
    Menu: {
      // No element of its own: its trigger and its content sit where the consumer puts them.
      props: placementProps({ side: "bottom", align: "start", offset: 4 }),
      render: [slot({ scope: { open: call("isOpen") } })],
    },
    MenuTrigger: {
      childrenDescription: "Visible label or control that opens the menu.",
      tag: "button",
      part: "trigger",
      class: ["wui-menu__trigger"],
      ref: "trigger",
    },
    MenuContent: {
      childrenDescription: "MenuItem, MenuGroup, MenuLabel and MenuSeparator parts of the menu.",
      tag: "div",
      part: "content",
      class: ["wui-menu__content"],
      // The items are numbered, and handed to Core, even while closed: the keys that open the
      // menu highlight the first or the last one that can be chosen.
      collect: {
        parts: ["MenuItem", "MenuCheckboxItem", "MenuRadioItem"],
        into: "setItems",
        by: "index",
        // Items inside a group are the menu's items too, in page order.
        through: ["MenuGroup"],
      },
      when: call("isOpen"),
      outsidePress: [],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the menu content, its trigger's included. Call `event.preventDefault()` to keep it open.",
        },
      },
      layer: {
        anchor: element("trigger"),
        portal: true,
        dismiss: method("close"),
        ...placedBy,
      },
      focus: {
        enter: false,
        back: element("trigger"),
        onlyWhenLost: true,
        followsHighlight: true,
        tabFrom: element("trigger"),
      },
    },
    MenuItem: {
      childrenDescription: "Visible label of the selectable menu command.",
      tag: "div",
      part: "item",
      class: ["wui-menu__item"],
      props: { disabled, ...shortcutProp },
      events: ["select"],
      args: [index, { disabled: prop("disabled"), onSelect: emit("select") }],
      children: [itemContent],
    },
    MenuCheckboxItem: {
      tag: "div",
      part: "item",
      class: ["wui-menu__item"],
      props: { disabled, ...shortcutProp },
      model: { checked: { type: "boolean", description: "Whether it is checked." } },
      events: ["select"],
      args: [
        index,
        {
          type: "checkbox",
          checked: model("checked"),
          disabled: prop("disabled"),
          onSelect: emit("select"),
          onCheckedChange: update("checked"),
        },
      ],
      children: [
        el("span", {
          part: "itemIndicator",
          args: [model("checked")],
          class: ["wui-menu__indicator"],
          children: [when(model("checked"), [icon("check")])],
        }),
        itemContent,
      ],
    },
    MenuRadioItem: {
      description: "One choice of several: checked while it is the one chosen.",
      tag: "div",
      part: "item",
      class: ["wui-menu__item"],
      props: {
        disabled,
        ...shortcutProp,
        value: { type: "string", required: true, description: "The value it stands for." },
        checked: { type: "boolean", description: "Whether it is the one chosen." },
      },
      events: ["select"],
      args: [
        index,
        {
          type: "radio",
          checked: prop("checked"),
          disabled: prop("disabled"),
          // The choice it stands for goes with the event.
          onSelect: emit("select", prop("value")),
        },
      ],
      children: [
        el("span", {
          part: "itemIndicator",
          args: [prop("checked")],
          class: ["wui-menu__indicator"],
          children: [when(prop("checked"), ["●"])],
        }),
        el("span", { class: ["wui-menu__label"], children: [slot()] }),
        shortcutHint("wui-menu__shortcut"),
      ],
    },
    MenuGroup: {
      childrenDescription: "Related menu items and their optional label.",
      description: "A group of items, labelled by the MenuLabel inside it.",
      tag: "div",
      part: "group",
      // The key its label's ID is made from: this group's own.
      own: { key: partId },
      args: [own("key")],
      provides: ["key"],
    },
    MenuLabel: {
      childrenDescription: "Visible heading for the associated menu items.",
      description:
        "A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it names the group.",
      tag: "div",
      part: "label",
      args: [item("key", { optional: true })],
    },
    MenuSeparator: {
      tag: "div",
      part: "separator",
      class: ["wui-menu__separator"],
      children: [],
    },
  },
  unrendered: {
    root: "The menu renders no element of its own (as React's): its state shows on its trigger and its content.",
  },
});
