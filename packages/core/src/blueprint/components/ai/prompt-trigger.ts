/*
 * Slash commands and @-mentions for the PromptInput inside it: a trigger character at a word start
 * opens a listbox at the caret, filtered by what follows. The textarea stays a textbox and keeps
 * focus; it points at the list and its highlighted option. It renders no element of its own.
 */
import {
  asProp,
  blueprint,
  call,
  eachAt,
  el,
  element,
  emit,
  fixed,
  from,
  get,
  ifElse,
  item,
  list,
  listens,
  none,
  omit,
  prop,
  slot,
  slotted,
  state,
  text,
  use,
  when,
} from "../../format";

const shown = (index: ReturnType<typeof prop>) => call("getItem", index);

export const promptTrigger = blueprint({
  name: "PromptTrigger",
  controller: "PromptTrigger",
  entry: "ai",
  options: {
    triggers: asProp({ required: true }),
    onQueryChange: from(ifElse(listens("queryChange"), emit("queryChange"), none)),
    onSelect: asProp(),
    loop: asProp(),
    closedContent: fixed("unmounted", "The popup is rendered only while open."),
    write: omit("A chosen item is written into the prompt's textarea as the user's own edit."),
    measureCaret: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    PromptTrigger: {
      childrenDescription: "Content associated with the trigger controller and its popup.",
      description:
        "Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no element of its own. `onSelect` may answer `false` to write nothing (a command that runs at once).",
      events: ["queryChange"],
      // Items the owner fetches arrive later: their count is said once they are in.
      effects: [{ follows: prop("triggers"), run: call("syncResults") }],
      render: [slot()],
    },
    PromptTriggerPopup: {
      childrenDescription:
        "Custom popup contents replacing the choices generated for the active trigger.",
      description:
        'The popup at the caret: the listbox, named by the trigger\'s `label`, and its status ("No matches", "Loading") outside it. Rendered only while open. Its content replaces the listbox and the status: a PromptTriggerItem for each of the shown items. The `item` slot (`{ item, index }`) replaces only each item\'s content.',
      tag: "div",
      part: "popup",
      when: state("open"),
      // At the caret, as it opens and as its query changes.
      effects: [
        {
          follows: list(state("kind"), state("query"), state("start")),
          run: call("placeAt", element("self")),
        },
      ],
      children: [
        slot({
          fallback: [
            el("div", {
              part: "listbox",
              children: [
                eachAt(
                  call("getItems"),
                  "entry",
                  "at",
                  [
                    // The `item` slot is each item's content (`{ item, index }`); its label and
                    // description without it.
                    when(
                      slotted("item"),
                      [
                        use("PromptTriggerItem", {
                          props: { index: item("at") },
                          children: [
                            slot({
                              name: "item",
                              scope: { item: item("entry"), index: item("at") },
                            }),
                          ],
                        }),
                      ],
                      [use("PromptTriggerItem", { props: { index: item("at") } })],
                    ),
                  ],
                  get(item("entry"), "value"),
                ),
              ],
            }),
            use("PromptTriggerEmpty"),
          ],
        }),
      ],
    },
    PromptTriggerItem: {
      childrenDescription: "Custom choice contents replacing the generated trigger-item label.",
      description:
        "One option. A press chooses it and leaves focus in the textarea; hovering highlights it. By default its label, then its description.",
      tag: "div",
      part: "item",
      args: [prop("index")],
      props: {
        index: { type: "number", required: true, description: "Its place among the items shown." },
      },
      children: [
        slot({
          fallback: [
            el("span", {
              part: "itemLabel",
              args: [prop("index")],
              children: [text(get(shown(prop("index")), "label"))],
            }),
            when(get(shown(prop("index")), "description"), [
              el("span", {
                part: "itemDescription",
                args: [prop("index")],
                children: [text(get(shown(prop("index")), "description"))],
              }),
            ]),
          ],
        }),
      ],
    },
    PromptTriggerEmpty: {
      description:
        'The list\'s status, outside the listbox: "No matches", "Loading"; hidden while there are items.',
      tag: "div",
      part: "status",
      children: [slot({ fallback: [text(call("getStatusText"))] })],
    },
  },
  unrendered: {
    textarea: "The PromptInput's textarea carries it (its `trigger`).",
  },
});
