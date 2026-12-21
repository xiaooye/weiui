/*
 * A transfer list: two multi-select listboxes, the available items and the chosen ones, with the
 * buttons between them that move the selected (or all) items across. Each list holds focus itself
 * and points at its active item; above it, a box that selects every item, and a search field. The
 * items are data (`sourceItems`); the values on the target side are its value.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  concat,
  eachAt,
  el,
  eq,
  fallback,
  get,
  item,
  model,
  type Node,
  prop,
  state,
  string,
  targetValue,
  text,
  when,
} from "../format";
import {
  formAnchor,
  formAnchorEffect,
  formValidity,
  formValueProps,
  formValues,
} from "./form-values";

type Side = "source" | "target";

/** One side: its header (select-all box, title, count), its search field, then its listbox. */
const panel = (side: Side): Node =>
  el("div", {
    part: side,
    args: [side],
    class: ["wui-transfer__list"],
    children: [
      el("div", {
        class: ["wui-transfer__header"],
        children: [
          el("label", {
            class: ["wui-transfer__header-label"],
            children: [
              el("input", {
                part: "selectAll",
                args: [side],
                ref: `${side}SelectAll`,
                class: ["wui-transfer__select-all"],
                // "Some selected" is a property of the box, not an attribute; the box toggles itself.
                properties: {
                  checked: eq(call("getCheckedState", side), true),
                  indeterminate: eq(call("getCheckedState", side), "mixed"),
                },
                children: [],
              }),
              el("span", {
                children: [
                  text(fallback(prop(`${side}Title`), string("transfer", `${side}Title`))),
                ],
              }),
            ],
          }),
          el("span", {
            // The CSS contract has no class for the count: React styles it in place, as here.
            style: {
              "font-size": "var(--wui-font-size-xs)",
              color: "var(--wui-color-muted-foreground)",
            },
            children: [
              text(
                concat(
                  get(call("getCount", side), "checked"),
                  "/",
                  get(call("getCount", side), "shown"),
                ),
              ),
            ],
          }),
        ],
      }),
      when(prop("searchable"), [
        el("div", {
          class: ["wui-transfer__search-wrap"],
          children: [
            el("input", {
              part: "search",
              args: [side],
              class: ["wui-transfer__search"],
              attrs: {
                placeholder: fallback(
                  prop("searchPlaceholder"),
                  string("transfer", "searchPlaceholder"),
                ),
              },
              on: { input: call("setSearch", side, targetValue) },
              children: [],
            }),
          ],
        }),
      ]),
      el("div", {
        part: "list",
        args: [side],
        class: ["wui-transfer__items"],
        children: [
          eachAt(
            call("getItems", side),
            `${side}Item`,
            `${side}Index`,
            [
              // The list holds focus and points at the active item: an item takes no focus.
              el("div", {
                part: "item",
                args: [side, item(`${side}Index`)],
                class: ["wui-transfer__item"],
                children: [
                  el("input", {
                    part: "itemCheckbox",
                    args: [side, item(`${side}Index`)],
                    children: [],
                  }),
                  text(get(item(`${side}Item`), "label")),
                ],
              }),
            ],
            get(item(`${side}Item`), "value"),
          ),
        ],
      }),
    ],
  });

/** A button that moves items across, shown as an arrow and named by Core. */
const moveButton = (from: Side, which: "all" | "checked", glyph: string): Node =>
  el("button", {
    part: "moveTrigger",
    args: [from, which],
    class: ["wui-transfer__move-btn"],
    children: [glyph],
  });

export const transfer = blueprint({
  name: "Transfer",
  controller: "Transfer",
  typeArguments: { Item: "CollectionItem" },
  options: {
    sourceItems: asProp({ required: true }),
    targetItems: asProp(),
    targetValues: asModel({ current: state("targetValues") }),
    filter: asProp(),
    sourceTitle: asProp(),
    targetTitle: asProp(),
  },
  parts: {
    Transfer: {
      tag: "div",
      part: "root",
      class: ["wui-transfer"],
      // The group is where assistive technology meets the transfer: its validity shows there.
      validity: formValidity(prop("name")),
      effects: [formAnchorEffect(model("targetValues"))],
      props: {
        ...formValueProps,
        searchable: {
          type: "boolean",
          description: "Shows a search field above each list that narrows it by its items' labels.",
        },
        searchPlaceholder: {
          type: "string",
          description: "What each empty search field reads. Default: the strings table's.",
        },
      },
      children: [
        panel("source"),
        el("div", {
          part: "controls",
          class: ["wui-transfer__actions"],
          children: [
            moveButton("source", "all", "»"),
            moveButton("source", "checked", "›"),
            moveButton("target", "checked", "‹"),
            moveButton("target", "all", "«"),
          ],
        }),
        panel("target"),
        formValues("transfer", model("targetValues")),
        // As React's: the form knows the values by an unnamed input that speaks for the group.
        formAnchor("transfer", {
          value: model("targetValues"),
          control: get(get(call("getRootProps"), "attributes"), "id"),
          required: prop("required"),
          form: prop("form"),
        }),
      ],
    },
  },
});
