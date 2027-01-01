/*
 * An autocomplete: a text field whose list offers the options the text leaves. Core's combobox,
 * set as an autocomplete behaves (`createAutocompleteController`): the list opens as the field
 * takes focus, narrows to the options whose label contains the text, and highlights the first
 * of them. The options are data (`options`, Core's `items`), filtered by Core; each renders as
 * its `option` slot says, and what shows when none is left is the `emptyState` slot. The field
 * keeps focus throughout.
 */
import {
  action,
  and,
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  core,
  defined,
  each,
  el,
  element,
  empty,
  fallback,
  fixed,
  from,
  get,
  icon,
  item,
  labelOf,
  list,
  method,
  model,
  not,
  preventDefault,
  prop,
  provided,
  slot,
  string,
  targetValue,
  text,
  use,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";
import { formProps, rootNaming } from "./shared";

export const autocomplete = blueprint({
  name: "AutoComplete",
  controller: "Autocomplete",
  options: {
    value: asModel(),
    inputValue: asModel(),
    // Open or closed: its own, or held by its owner, as a combobox's.
    open: asModel({ current: call("isOpen") }),
    // React's name for them, kept (as MultiSelect's): a consumer gives the options.
    items: from(prop("options")),
    filter: asProp(),
    // An autocomplete's own defaults, which its controller applies only while none is given.
    openOnFocus: asProp({ default: true }),
    autoHighlight: asProp({ default: true }),
    loop: asProp({ default: false }),
    allowCustomValue: asProp(),
    disabled: asProp(),
    loading: asProp(),
    closedContent: fixed("unmounted", "The list is rendered only while open."),
    // The autocomplete speaks with the combobox's words.
    strings: from(provided("strings", "combobox")),
  },
  parts: {
    AutoComplete: {
      tag: "div",
      part: "root",
      class: ["wui-autocomplete"],
      props: {
        options: {
          type: { core: "readonly CollectionItem[]" },
          required: true,
          description: "The options the list offers, as far as the text leaves them.",
        },
        emptyText: {
          type: "string",
          description:
            "What the list says when the text leaves no option. Default: the strings table's.",
        },
        ...formProps,
        label: { type: "string", description: "Names the field (its `aria-label`)." },
        placeholder: { type: "string", description: "What the empty field reads." },
        clearable: {
          type: "boolean",
          description: "Offers a button that empties the field while it holds text.",
        },
      },
      effects: [
        // The form hears of each change.
        formAnchorEffect(model("value")),
        // The loading status is rendered empty, and says its words a frame later.
        {
          while: and(call("isOpen"), prop("loading")),
          run: core("sayInRegion", element("status"), string("combobox", "loading")),
        },
      ],
      children: [
        el("div", {
          class: ["wui-autocomplete__wrapper"],
          ref: "wrapper",
          children: [
            el("input", {
              part: "input",
              ref: "input",
              class: ["wui-autocomplete__input"],
              attrs: { placeholder: prop("placeholder") },
              validity: formValidity(prop("name"), {
                ...rootNaming,
                "aria-label": fallback(prop("label"), attr("aria-label")),
              }),
              on: { input: call("setInputValue", targetValue) },
              children: [],
            }),
            when(and(prop("clearable"), call("canClear")), [
              el("button", {
                part: "clearTrigger",
                class: ["wui-autocomplete__clear"],
                // The button goes with the text it clears: focus goes back to the field.
                on: { click: action("focusAfterRender", element("input")) },
                children: [icon("close")],
              }),
            ]),
            when(call("isOpen"), [
              use("AutoCompleteList", {
                children: [
                  // The loading status and the empty state sit beside the listbox, not in it: a
                  // listbox holds options only.
                  el("div", {
                    part: "content",
                    // Named as the field is named, never by the text in it.
                    args: [labelOf(element("input"))],
                    children: [
                      each(
                        call("getItems"),
                        "suggestion",
                        [
                          el("div", {
                            part: "item",
                            args: [call("indexOf", get(item("suggestion"), "value"))],
                            class: ["wui-autocomplete__item"],
                            children: [
                              slot({
                                name: "option",
                                scope: { option: item("suggestion") },
                                fallback: [text(get(item("suggestion"), "label"))],
                              }),
                            ],
                          }),
                        ],
                        get(item("suggestion"), "value"),
                      ),
                    ],
                  }),
                  when(prop("loading"), [
                    el("div", {
                      class: ["wui-autocomplete__loading"],
                      children: [
                        el("span", {
                          attrs: { "aria-hidden": "true" },
                          children: [text(string("combobox", "loading"))],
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
                  when(and(not(prop("loading")), empty(call("getItems"))), [
                    slot({
                      name: "emptyState",
                      fallback: [
                        el("div", {
                          part: "empty",
                          class: ["wui-autocomplete__empty"],
                          children: [
                            text(fallback(prop("emptyText"), string("combobox", "empty"))),
                          ],
                        }),
                      ],
                    }),
                  ]),
                ],
              }),
            ]),
          ],
        }),
        when(defined(prop("name")), [
          el("input", {
            part: "hiddenInput",
            args: [prop("name"), prop("required"), prop("disabled")],
            attrs: { form: prop("form") },
            children: [],
          }),
        ]),
        // As React's: the form knows the value by an unnamed input that speaks for the field.
        formAnchor("autocomplete", {
          value: model("value"),
          control: get(get(call("getInputProps"), "attributes"), "id"),
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
          // A reset brings back the first value, and the text that goes with it.
          reset: list(
            call("syncValue", fallback(prop("defaultValue"), "")),
            call(
              "syncInputValue",
              fallback(prop("defaultInputValue"), get(call("getSelectedItem"), "label"), ""),
            ),
          ),
        }),
      ],
    },
    AutoCompleteList: {
      description:
        "The open list, which the autocomplete renders itself and fills: the listbox of the options the text leaves, and beside it the loading status or what it says when none is left.",
      tag: "div",
      class: ["wui-autocomplete__list"],
      // The field and its clear button are the autocomplete's own: a press on them is not outside.
      outsidePress: [element("wrapper")],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          fromRoot: true,
          description:
            "Called when a press lands outside both the list and its field (including the clear button). Call `event.preventDefault()` to keep it open.",
        },
      },
      layer: {
        anchor: element("input"),
        offset: 4,
        matchWidth: true,
        dismiss: method("close"),
      },
      // A press in the list keeps focus in the field.
      on: { mousedown: preventDefault },
      children: [slot()],
    },
  },
  unrendered: {
    trigger: "The field opens the list itself, as it takes focus or with the arrow keys.",
  },
});
