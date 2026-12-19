/*
 * A command palette: a modal dialog holding a search field and the commands it leaves, under their
 * headings while nothing is searched. Ctrl/⌘+K anywhere on the page opens and closes it; a
 * command's own shortcut runs it while it is open. The commands are data (`items`): each runs its
 * own `onSelect`, and the palette reports it as `select`.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  core,
  each,
  el,
  element,
  empty,
  fallback,
  fixed,
  from,
  get,
  item,
  method,
  not,
  prop,
  provided,
  slot,
  string,
  targetValue,
  text,
  use,
  when,
} from "../format";
import { shortcutHint } from "./shared";

const label = (entry: string) => get(get(item(entry), "item"), "label");
const shortcut = (entry: string) => get(get(item(entry), "item"), "shortcut");
const icon = (entry: string) => get(get(item(entry), "item"), "icon");
const loadingLabel = fallback(prop("loadingLabel"), string("commandPalette", "loading"));

export const commandPalette = blueprint({
  name: "CommandPalette",
  controller: "CommandPalette",
  // A command's icon is the runtime's content (`Content`: React's `ReactNode`).
  typeArguments: { Item: "CommandPaletteItem<Content>" },
  options: {
    open: asModel({ current: call("isOpen") }),
    items: asProp({ required: true }),
    onSelect: asProp(),
    filter: asProp(),
    recent: asProp(),
    loading: asProp(),
    label: asProp(),
    modal: asProp(),
    outsideInteraction: fixed(
      "reported",
      "The page reports every press outside the palette, the overlay's included, so that `onInteractOutside` can keep it open.",
    ),
    // Shortcuts are matched, and shown, for the platform the provider reads once hydrated.
    platform: from(provided("platform")),
  },
  parts: {
    CommandPalette: {
      description:
        "The palette: a modal dialog, shown while open, that Ctrl/⌘+K anywhere on the page opens and closes.",
      tag: "dialog",
      part: "root",
      class: ["wui-command"],
      props: {
        placeholder: {
          type: "string",
          description: "What the empty search field reads. Default: the strings table's.",
        },
        emptyText: {
          type: "string",
          description: "What the list reads when no command matches. Default: the strings table's.",
        },
        loadingLabel: {
          type: "string",
          description: "What it says while `loading`. Default: the strings table's.",
        },
      },
      when: call("isOpen"),
      // Modal (`modal`, the default): a `<dialog>` shown with `showModal()` where the browser
      // can; the page behind does not scroll. Where the browser has no top layer, the overlay dims
      // the page (a press on it is reported as one outside, below), and the palette moves to the end
      // of the page.
      // Not modal: a popover, the page behind usable and scrolling, focus free to leave.
      layer: {
        modal: call("isModal"),
        lockScroll: call("isModal"),
        dismiss: method("close"),
        backdrop: "overlay",
        backdropClass: "wui-command-overlay",
        portal: true,
      },
      // Focus goes to the search field as it opens, stays inside while modal, and returns as it closes.
      focus: { trap: call("isModal") },
      // A press on the backdrop of a palette in the top layer closes it, as one on the overlay does.
      outsidePress: [],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the palette. Call `event.preventDefault()` to keep it open.",
        },
      },
      documentKeys: { while: true, call: "shortcutKeydown" },
      effects: [
        // Opened, by a click, the shortcut or its owner: a blank search, the first command active.
        // Open from the start (its owner's `open`) counts too.
        { while: call("isOpen"), run: call("opened") },
        // The loading status is rendered empty, and says its words a frame later.
        {
          while: and(call("isOpen"), prop("loading")),
          run: core("sayInRegion", element("status"), loadingLabel),
        },
      ],
      children: [
        el("div", {
          class: ["wui-command__input-wrapper"],
          children: [
            el("span", {
              class: ["wui-command__icon"],
              attrs: { "aria-hidden": "true" },
              children: ["⌕"],
            }),
            el("input", {
              part: "input",
              class: ["wui-command__input"],
              attrs: {
                placeholder: fallback(prop("placeholder"), string("commandPalette", "placeholder")),
              },
              on: { input: call("setQuery", targetValue) },
              children: [],
            }),
          ],
        }),
        el("div", {
          part: "list",
          class: ["wui-command__list"],
          children: [
            when(and(not(prop("loading")), not(empty(call("getGroups")))), [
              each(
                call("getGroups"),
                "group",
                [
                  el("div", {
                    part: "group",
                    args: [item("group")],
                    children: [
                      when(get(item("group"), "label"), [
                        el("div", {
                          part: "groupLabel",
                          args: [item("group")],
                          class: ["wui-command__group-label"],
                          children: [text(get(item("group"), "label"))],
                        }),
                      ]),
                      each(
                        get(item("group"), "entries"),
                        "entry",
                        [
                          // The field keeps focus and points at the active command.
                          el("div", {
                            part: "item",
                            args: [get(item("entry"), "index")],
                            class: ["wui-command__item"],
                            children: [
                              when(icon("entry"), [
                                el("span", {
                                  class: ["wui-command__item-icon"],
                                  attrs: { "aria-hidden": "true" },
                                  children: [text(icon("entry"))],
                                }),
                              ]),
                              el("span", {
                                class: ["wui-command__item-label"],
                                children: [text(label("entry"))],
                              }),
                              // Said as the option's key shortcut; its name is its label.
                              shortcutHint("wui-command__item-shortcut", shortcut("entry")),
                            ],
                          }),
                        ],
                        get(get(item("entry"), "item"), "id"),
                      ),
                    ],
                  }),
                ],
                get(item("group"), "key"),
              ),
            ]),
          ],
        }),
        // The loading status and the empty state sit beside the listbox, not in it: a listbox holds
        // options only.
        when(prop("loading"), [
          el("div", {
            class: ["wui-command-palette__loading"],
            children: [
              el("span", {
                attrs: { "aria-hidden": "true" },
                children: [use("Spinner", { props: { size: "sm", label: "" } })],
              }),
              el("span", {
                class: ["wui-command-palette__loading-label"],
                attrs: { "aria-hidden": "true" },
                children: [text(loadingLabel)],
              }),
              el("span", {
                part: "loading",
                ref: "status",
                class: ["wui-sr-only"],
                children: [],
              }),
            ],
          }),
        ]),
        when(and(not(prop("loading")), empty(call("getGroups"))), [
          // The consumer's own empty state stands in for the list's message.
          slot({
            name: "emptyState",
            fallback: [
              el("div", {
                part: "empty",
                class: ["wui-command__empty"],
                children: [text(fallback(prop("emptyText"), string("commandPalette", "empty")))],
              }),
            ],
          }),
        ]),
      ],
    },
  },
});
