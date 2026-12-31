import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  core,
  defined,
  each,
  el,
  element,
  emit,
  eq,
  fixed,
  from,
  get,
  icon,
  ifElse,
  index,
  item,
  method,
  model,
  type Node,
  none,
  not,
  omit,
  or,
  own,
  partId,
  prop,
  setOwn,
  slot,
  slotted,
  string,
  text,
  update,
  when,
} from "../format";
import { placedBy, placementProps, shortcutHint, shortcutProp } from "./shared";

/** One row of a menu given as data: its icon or its mark, its label, and what stands under it. */
const row = (key: string) => get(item("row"), key);
const action = (key: string) => get(row("action"), key);
const rowContent: readonly Node[] = [
  when(defined(action("checked")), [
    el("span", {
      part: "itemIndicator",
      args: [action("checked")],
      class: ["wui-menu__indicator"],
      children: [when(action("checked"), [icon("check")])],
    }),
  ]),
  when(defined(action("icon")), [
    el("span", { part: "itemIcon", class: ["wui-menu__icon"], children: [text(action("icon"))] }),
  ]),
  el("span", {
    class: ["wui-menu__label"],
    children: [
      text(row("label")),
      when(defined(row("help")), [
        el("span", { class: ["wui-menu__description"], children: [text(row("help"))] }),
      ]),
    ],
  }),
];
const rowClass = [
  "wui-menu__item",
  { class: "wui-menu__item--destructive", when: eq(action("color"), "destructive") },
];
const actionRow = (tag: "div" | "a", more: readonly Node[] = []) =>
  el(tag, {
    part: "item",
    method: "getActionRowProps",
    args: [item("row")],
    class: rowClass,
    children: [...rowContent, ...more],
  });
const rows: Node = each(
  call("getActionRows"),
  "row",
  [
    when(row("parted"), [
      el("div", { part: "separator", class: ["wui-menu__separator"], children: [] }),
    ]),
    when(eq(row("kind"), "back"), [
      el("div", {
        part: "item",
        method: "getActionRowProps",
        args: [item("row")],
        class: ["wui-menu__item", "wui-menu__back"],
        children: [
          el("span", {
            part: "itemIcon",
            class: ["wui-menu__icon"],
            children: [icon("chevron-left")],
          }),
          el("span", { class: ["wui-sr-only"], children: [text(string("drawer", "back"))] }),
          el("span", { class: ["wui-menu__label"], children: [text(row("label"))] }),
        ],
      }),
    ]),
    when(eq(row("kind"), "loading"), [
      el("div", {
        class: ["wui-menu__loading"],
        attrs: { role: "status" },
        children: [text(row("label"))],
      }),
    ]),
    when(eq(row("kind"), "link"), [
      actionRow("a", [
        when(row("external"), [
          el("span", { part: "itemIcon", class: ["wui-menu__next"], children: ["↗"] }),
        ]),
      ]),
    ]),
    when(eq(row("kind"), "action"), [
      actionRow("div", [
        when(defined(action("actions")), [
          el("span", {
            part: "itemIcon",
            class: ["wui-menu__icon", "wui-menu__next"],
            children: [icon("chevron-left")],
          }),
        ]),
      ]),
    ]),
  ],
  row("key"),
);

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

const closeOnSelect = {
  type: "boolean",
  default: true,
  description:
    "Whether choosing it closes the menu. Off, the menu stays, for several choices in a row or a next step in the same menu.",
} as const;

/** The content is a sheet on a phone: it then renders the sheet around what it holds. */
const sheet = eq(prop("narrow"), "sheet");
const title = when(defined(prop("title")), [
  el("div", {
    part: "title",
    class: ["wui-menu__title", { class: "wui-menu__title--whole", when: prop("wholeTitle") }],
    children: [text(prop("title"))],
  }),
]);
/** Opened from its context trigger it is placed there, and focus goes back to what had it. */
const back = ifElse(call("openedFromContext"), none, element("trigger"));

export const menu = blueprint({
  name: "Menu",
  controller: "Menu",
  // An action's icon is the runtime's content (`Content`: React's `ReactNode`).
  typeArguments: { Action: "MenuAction<Content>" },
  options: {
    actions: asProp(),
    moreAfter: asProp(),
    step: asProp(),
    onStepChange: from(emit("stepChange")),
    onAction: from(emit("action")),
    loop: omit("The arrows wrap, the default."),
    // Open or closed: its own, or held by its owner (`v-model:open`, `open` / `onOpenChange`).
    open: asModel({ current: call("isOpen") }),
    // Focus follows the highlighted item, so the first one takes it as the menu opens.
    highlightOnOpen: fixed("first", "Focus follows the highlight: the first item takes it."),
    // A press outside the content, the trigger's included, closes it; a click only opens it.
    triggerAction: fixed("open", "A press on the trigger of an open menu is a press outside it."),
    closedContent: fixed("unmounted", "The content is rendered only while open."),
    scheduler: omit("The page's timers wait a long press out, the default."),
  },
  parts: {
    Menu: {
      // No element of its own: its trigger and its content sit where the consumer puts them.
      props: placementProps({ side: "bottom", align: "start", offset: 4 }),
      events: ["action", "stepChange"],
      render: [slot({ scope: { open: call("isOpen") } })],
      // A long press under way when it goes opens nothing.
      dispose: "cancelPending",
    },
    MenuTrigger: {
      childrenDescription: "Visible label or control that opens the menu.",
      tag: "button",
      part: "trigger",
      class: ["wui-menu__trigger"],
      ref: "trigger",
    },
    MenuContextTrigger: {
      childrenDescription: "What the menu belongs to: a card, a row, a list entry.",
      description:
        "Opens the menu where it is asked for: a right click, a long press (520 ms), the context menu key or Shift+F10. A text field in it keeps the browser's own menu. Keep a visible MenuTrigger beside it: not everyone can hold a finger down, or knows to.",
      tag: "div",
      part: "contextTrigger",
      class: ["wui-menu__context-trigger"],
      ref: "contextTrigger",
    },
    MenuContent: {
      childrenDescription: "MenuItem, MenuGroup, MenuLabel and MenuSeparator parts of the menu.",
      tag: "div",
      part: "content",
      class: ["wui-menu__content"],
      asChild: true,
      props: {
        narrow: {
          type: { oneOf: ["popover", "sheet"] },
          default: "popover",
          description:
            "What it is on a phone (up to 40rem wide, or a touch screen up to 37.5rem high): a popover beside its trigger, or a sheet on the bottom edge that a finger can pull down.",
        },
        title: {
          type: "string",
          description:
            "What it is about, the entry it belongs to: it names the menu, and shows at the top of the sheet.",
          hostName: "menu-content-title",
        },
        wholeTitle: {
          type: "boolean",
          description:
            "Shows its `title` whole, on several lines, and beside its trigger as well: for a name one line cannot hold.",
        },
      },
      args: [{ titled: defined(prop("title")) }],
      attrs: { "data-narrow": ifElse(sheet, "sheet", none) },
      // The items are numbered, and handed to Core, even while closed: the keys that open the
      // menu highlight the first or the last one that can be chosen.
      collect: {
        parts: ["MenuItem", "MenuCheckboxItem", "MenuRadioItem"],
        into: "setItems",
        by: "index",
        // Items inside a group are the menu's items too, in page order.
        through: ["MenuGroup"],
      },
      // A sheet stays on the page from its first opening on: the stylesheet slides it out. A
      // popover stays for as long as it takes to fade out.
      when: or(call("isOpen"), own("opened")),
      own: { opened: call("isOpen") },
      effects: [
        { rises: call("isOpen"), run: setOwn("opened", true) },
        // Opened by its owner, too, it begins at its own actions.
        { rises: call("isOpen"), run: call("startOver") },
        { follows: call("getStepKey"), run: call("enterStep", element("self")) },
        {
          while: and(own("opened"), not(call("isOpen")), not(sheet)),
          run: core("afterExit", element("self"), setOwn("opened", false)),
        },
        { while: and(call("isOpen"), sheet), run: call("holdSheet", element("sheet")) },
      ],
      outsidePress: [],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the menu content, its trigger's included. Call `event.preventDefault()` to keep it open.",
        },
      },
      layer: {
        anchor: ifElse(call("openedFromContext"), element("contextTrigger"), element("trigger")),
        portal: true,
        dismiss: method("close"),
        ...placedBy,
      },
      focus: {
        enter: false,
        back,
        onlyWhenLost: true,
        followsHighlight: true,
        tabFrom: back,
      },
      children: [
        when(
          sheet,
          [
            el("div", {
              part: "sheet",
              class: ["wui-menu__sheet"],
              ref: "sheet",
              children: [
                el("span", {
                  class: ["wui-menu__grip"],
                  attrs: { "aria-hidden": "true" },
                  children: [],
                }),
                title,
                rows,
                slot(),
              ],
            }),
          ],
          [title, rows, slot()],
        ),
      ],
    },
    MenuItem: {
      childrenDescription: "Visible label of the selectable menu command.",
      tag: "div",
      part: "item",
      method: "getItemProps",
      class: ["wui-menu__item"],
      variants: { color: { default: "", destructive: "wui-menu__item--destructive" } },
      defaultVariants: { color: "default" },
      variantDescriptions: { color: "What choosing it does: `destructive` for what deletes." },
      props: {
        disabled,
        dim: {
          type: "boolean",
          description:
            "Not possible for now, yet reached and chosen as ever: it is drawn faintly and says `aria-disabled`, and choosing it can tell why.",
        },
        description: { type: "string", description: "A line of fainter text under its label." },
        closeOnSelect,
        ...shortcutProp,
      },
      events: ["select"],
      args: [
        index,
        {
          disabled: prop("disabled"),
          dim: prop("dim"),
          closeOnSelect: prop("closeOnSelect"),
          onSelect: emit("select"),
        },
      ],
      children: [
        when(slotted("icon"), [
          el("span", {
            part: "itemIcon",
            class: ["wui-menu__icon"],
            children: [slot({ name: "icon" })],
          }),
        ]),
        when(
          or(slotted("icon"), defined(prop("description")), defined(prop("shortcut"))),
          [
            el("span", {
              class: ["wui-menu__label"],
              children: [
                slot(),
                when(defined(prop("description")), [
                  el("span", {
                    class: ["wui-menu__description"],
                    children: [text(prop("description"))],
                  }),
                ]),
              ],
            }),
            shortcutHint("wui-menu__shortcut"),
          ],
          [slot()],
        ),
      ],
    },
    MenuCheckboxItem: {
      tag: "div",
      part: "item",
      method: "getItemProps",
      class: ["wui-menu__item"],
      props: { disabled, closeOnSelect, ...shortcutProp },
      model: { checked: { type: "boolean", description: "Whether it is checked." } },
      events: ["select"],
      args: [
        index,
        {
          type: "checkbox",
          checked: model("checked"),
          disabled: prop("disabled"),
          closeOnSelect: prop("closeOnSelect"),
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
      method: "getItemProps",
      class: ["wui-menu__item"],
      props: {
        disabled,
        ...shortcutProp,
        value: { type: "string", required: true, description: "The value it stands for." },
        checked: { type: "boolean", description: "Whether it is the one chosen." },
        closeOnSelect,
      },
      events: ["select"],
      args: [
        index,
        {
          type: "radio",
          checked: prop("checked"),
          disabled: prop("disabled"),
          closeOnSelect: prop("closeOnSelect"),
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
