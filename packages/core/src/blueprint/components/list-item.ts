/*
 * One item of a list, a row or a card's worth: its title is a link (`href`) or a button
 * (`select`), and a press anywhere on the item is that title's. The controls in its slots stand
 * beside the title, never inside it, so each keeps its own press and its own place in the reading
 * order. The title comes first on the page, whatever is drawn before it.
 *
 * Its slots are placed by a grid on the item itself, with no wrapper around several of them: in
 * HTML of the consumer's each is then a child of the element, marked for its slot. It is styled by
 * class alone: as the child of a menu's context trigger, the item's element is that part.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  context,
  core,
  defined,
  each,
  el,
  element,
  emit,
  eq,
  fallback,
  from,
  get,
  icon,
  ifElse,
  item,
  listens,
  type Node,
  none,
  not,
  or,
  prop,
  service,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";
import { roomProp, roomStyle } from "./shared";

/** How much room the items of a list take. */
export const listDensities = { oneOf: ["dense", "comfortable", "relaxed"] } as const;

const group = context("ListGroup");
const density = fallback(prop("density"), get(context("List"), "density"), "comfortable");
/** The most lines a text of the item takes. */
const cut = (name: string) => ({
  class: { class: "wui-lines", when: defined(prop(name)) },
  style: { "--wui-lines": prop(name) },
});
const described = or(slotted("description"), defined(prop("description")));

/** The title, and what is read after it. */
const name: readonly Node[] = [
  el("span", {
    class: ["wui-list-item__title", cut("titleLines").class],
    style: cut("titleLines").style,
    children: [slot({ name: "title", fallback: [text(prop("title"))] })],
  }),
  when(prop("selected"), [
    " ",
    el("span", { class: ["wui-sr-only"], children: [text(string("listItem", "selected"))] }),
  ]),
];
const link = (tag: string) =>
  el(tag, { part: "link", class: ["wui-list-item__link"], children: name });

const strip = (side: "start" | "end") => {
  const action = call("getAction", side);
  return when(defined(action), [
    el("div", {
      part: "action",
      args: [side],
      class: ["wui-list-item__action"],
      children: [
        el("span", {
          class: ["wui-list-item__action-label"],
          children: [
            when(defined(get(action, "icon")), [text(get(action, "icon"))]),
            text(get(action, "label")),
          ],
        }),
      ],
    }),
  ]);
};

/** A column at the end of the item: there with its content, or for the room it is to keep. */
const column = (name: string, width: string) =>
  when(or(slotted(name), defined(prop(width))), [
    el("div", { class: [`wui-list-item__${name}`], children: [slot({ name })] }),
  ]);

/**
 * What stands at the end of the row of a setting: what it is now, its switch (drawn only: the item
 * is the switch), and the sign that a press goes on from here. The `trailing` slot stands in for it.
 */
const setting: Node = when(
  and(
    not(slotted("trailing")),
    or(defined(prop("value")), prop("chevron"), defined(prop("checked"))),
  ),
  [
    el("div", {
      class: ["wui-list-item__trailing", "wui-list-item__setting"],
      children: [
        when(defined(prop("value")), [
          el("span", { class: ["wui-list-item__value"], children: [text(prop("value"))] }),
        ]),
        when(defined(prop("checked")), [
          el("span", {
            class: [
              "wui-list-item__switch",
              { class: "wui-list-item__switch--on", when: prop("checked") },
            ],
            attrs: { "aria-hidden": "true" },
            children: [],
          }),
        ]),
        when(prop("chevron"), [
          el("span", {
            class: ["wui-list-item__chevron"],
            attrs: { "aria-hidden": "true" },
            children: [icon("chevron-left")],
          }),
        ]),
      ],
    }),
  ],
);

/**
 * One of several, at the end of its row: side by side where there is room, by the stylesheet, and
 * in the browser's own list where not, which on a phone is the system's. That one reaches over the
 * whole row, as a link does. Each is named by the title, whatever it is made of.
 */
const named = el("span", { class: ["wui-sr-only"], children: [text(prop("title"))] });
const choice: Node = when(and(defined(prop("options")), not(slotted("trailing"))), [
  el("div", {
    class: [
      "wui-list-item__trailing",
      "wui-list-item__choice",
      {
        class: "wui-list-item__choice--short",
        when: and(call("isChoiceShort"), not(call("isChoiceTiny"))),
      },
      { class: "wui-list-item__choice--tiny", when: call("isChoiceTiny") },
    ],
    children: [
      when(call("isChoiceShort"), [
        el("fieldset", {
          part: "choices",
          class: ["wui-list-item__choices"],
          children: [
            el("legend", { class: ["wui-sr-only"], children: [text(prop("title"))] }),
            each(
              prop("options"),
              "option",
              [
                el("button", {
                  part: "choice",
                  args: [item("option")],
                  children: [text(get(item("option"), "label"))],
                }),
              ],
              get(item("option"), "value"),
            ),
          ],
        }),
      ]),
      el("label", {
        class: ["wui-list-item__select"],
        children: [
          named,
          el("span", {
            class: ["wui-list-item__value"],
            attrs: { "aria-hidden": "true" },
            children: [text(call("getChoiceLabel"))],
          }),
          el("span", {
            class: ["wui-list-item__chevron"],
            attrs: { "aria-hidden": "true" },
            children: [icon("chevron-down")],
          }),
          el("select", {
            part: "select",
            children: [
              each(
                prop("options"),
                "option",
                [
                  el("option", {
                    attrs: {
                      value: get(item("option"), "value"),
                      disabled: get(item("option"), "disabled"),
                    },
                    children: [text(get(item("option"), "label"))],
                  }),
                ],
                get(item("option"), "value"),
              ),
            ],
          }),
        ],
      }),
    ],
  }),
]);
export const listItem = blueprint({
  name: "ListItem",
  controller: "ListItem",
  // A swipe's icon is the runtime's content (`Content`: React's `ReactNode`).
  typeArguments: { Action: "ListItemAction<Content>" },
  options: {
    href: asProp(),
    external: asProp({ optional: true }),
    // Given only where the consumer listens: an item without a link is then a button.
    onSelect: from(ifElse(listens("select"), emit("select"), none)),
    checked: asProp({ optional: true }),
    onCheckedChange: from(emit("checkedChange")),
    options: asProp(),
    choice: asProp(),
    onChoiceChange: from(emit("choiceChange")),
    disabled: asProp(),
    selected: asProp(),
    current: asProp(),
    expanded: asProp({ optional: true }),
    swipeStart: asProp(),
    swipeEnd: asProp(),
    direction: from(service("readDirection")),
  },
  parts: {
    ListItem: {
      childrenDescription: "More of the item, below the rest: a row of buttons, answers to it.",
      description:
        "One item: a title that is a link (`href`) or a button (`onSelect`) and takes a press anywhere on the item, and slots around it whose own controls keep theirs.",
      tag: "div",
      part: "root",
      class: [
        "wui-list-item",
        { class: "wui-list-item--dense", when: eq(density, "dense") },
        { class: "wui-list-item--relaxed", when: eq(density, "relaxed") },
        { class: "wui-list-item--pressable", when: not(eq(call("getElement"), "div")) },
        { class: "wui-list-item--swipeable", when: call("isSwipeable") },
        { class: "wui-list-item--led", when: slotted("leading") },
        { class: "wui-list-item--described", when: described },
        {
          class: "wui-list-item--control",
          when: and(slotted("trailing"), not(slotted("meta"))),
        },
        { class: "wui-list-item--handled", when: prop("handle") },
        { class: "wui-list-item--read", when: prop("read") },
        { class: "wui-list-item--current", when: prop("current") },
        { class: "wui-list-item--unlined", when: prop("unlined") },
        { class: "wui-list-item--meta-width", when: defined(prop("metaWidth")) },
        { class: "wui-list-item--trailing-width", when: defined(prop("trailingWidth")) },
        "wui-list-item--status-{status}",
      ],
      // Said to the item: an element's page brings its columns itself.
      style: {
        "--wui-list-item-meta-width": core("cssLength", prop("metaWidth")),
        "--wui-list-item-trailing-width": core("cssLength", prop("trailingWidth")),
        ...roomStyle,
      },
      variants: {
        variant: {
          row: "wui-list-item--row",
          bare: "wui-list-item--bare",
          cover: "wui-list-item--cover",
        },
        color: { default: "", warning: "wui-list-item--warning" },
      },
      defaultVariants: { variant: "row", color: "default" },
      variantDescriptions: {
        variant:
          "`row` is inset from its edges and has a thin line over it. `bare` draws nothing: a picture on top, the title under it, `meta` and `trailing` on the last line; it is there for the press, the tint and the swipes. `cover` is its `leading`, a picture, with its words on it.",
        color: "`warning` gives its title the colour of something that needs a look.",
      },
      props: {
        title: {
          type: "string",
          description: "What the item is; the `title` slot can stand in for it.",
          hostName: "list-item-title",
        },
        description: {
          type: "string",
          description: "Smaller text under the title; the `description` slot can stand in for it.",
        },
        value: {
          type: "string",
          description:
            "What the setting it stands for is now, in faint text at its end. The `trailing` slot stands in for it, for `checked` and for `chevron`.",
        },
        handle: {
          type: "boolean",
          description:
            "A handle at its end that moves it, in a List with `onReorder`: held by a finger or a mouse, or with the arrow keys on it.",
        },
        arrived: {
          type: "boolean",
          description:
            "The reader came for it, from a link or a search: it is scrolled into view and marked for a moment, each time this turns true.",
        },
        chevron: {
          type: "boolean",
          description: "The sign at its end that a press goes on from here: to a page, a choice.",
        },
        titleLines: {
          type: "number",
          description: "The most lines the title takes, the rest cut with an ellipsis.",
        },
        descriptionLines: {
          type: "number",
          description: "The most lines the description takes, the rest cut with an ellipsis.",
        },
        ...roomProp,
        read: {
          type: "boolean",
          description: "Whether it was opened before: its title is fainter.",
        },
        unlined: {
          type: "boolean",
          description:
            "A row without the thin line over it, where a picture at its start keeps the rows apart.",
        },
        density: {
          type: listDensities,
          optional: true,
          description:
            "The room a row takes, over its List's. Default: the List's. A `dense` cover is a low one: its words stand near its lower edge.",
        },
        status: {
          type: { oneOf: ["success", "warning", "neutral"] },
          description:
            "A dot before its description, in the color of how the thing it stands for is.",
        },
        metaWidth: {
          type: "string | number",
          description:
            "The width kept for `meta`, whether it has any: for rows that share no List, a virtual list's. A number is pixels.",
        },
        trailingWidth: {
          type: "string | number",
          description:
            "The width kept for `trailing`, whether it has any: for rows that share no List, a virtual list's. A number is pixels.",
        },
      },
      events: ["select", "checkedChange", "choiceChange"],
      // The next row of its list draws no line against a tinted one.
      effects: [
        { while: prop("arrived"), run: core("arriveAt", element("self"), "center") },
        { while: prop("selected"), beforePaint: true, run: call("markSelected", element("self")) },
      ],
      // In a virtual list the element around it is the list item.
      defaults: {
        role: ifElse(or(defined(context("List")), defined(group)), "listitem", none),
      },
      children: [
        strip("start"),
        strip("end"),
        when(
          eq(call("getElement"), "a"),
          [link("a")],
          [
            when(
              eq(call("getElement"), "button"),
              [link("button")],
              [el("div", { class: ["wui-list-item__name"], children: name })],
            ),
          ],
        ),
        when(described, [
          el("div", {
            class: ["wui-list-item__description", cut("descriptionLines").class],
            style: cut("descriptionLines").style,
            children: [slot({ name: "description", fallback: [text(prop("description"))] })],
          }),
        ]),
        when(slotted("leading"), [
          el("div", { class: ["wui-list-item__leading"], children: [slot({ name: "leading" })] }),
        ]),
        column("meta", "metaWidth"),
        column("trailing", "trailingWidth"),
        setting,
        choice,
        when(prop("handle"), [
          el("button", {
            part: "handle",
            class: ["wui-list-item__handle"],
            attrs: { "aria-label": string("listItem", "move") },
            children: [],
          }),
        ]),
        when(slotted(), [
          el("div", { part: "content", class: ["wui-list-item__content"], children: [slot()] }),
        ]),
      ],
    },
  },
});
