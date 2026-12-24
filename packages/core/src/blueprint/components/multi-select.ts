/*
 * A multi-select: a select-only combobox whose listbox allows several choices. Each chosen value
 * shows in the combobox with a button that unchooses it; the open list has a search field beside
 * it, an option that chooses every option where asked, and its loading status. The options are
 * data (`options`, Core's `items`), listed under their groups' headings where asked; the combobox
 * keeps focus, pointing at the active option.
 */
import {
  asModel,
  asProp,
  attr,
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
  list,
  method,
  not,
  omit,
  preventDefault,
  prop,
  rootProp,
  string,
  targetValue,
  text,
  use,
  when,
} from "../format";
import {
  formAnchor,
  formAnchorEffect,
  formValidity,
  formValueProps,
  formValues,
} from "./form-values";
import { rootNaming } from "./shared";

export const multiSelect = blueprint({
  name: "MultiSelect",
  controller: "MultiSelect",
  typeArguments: { Item: "MultiSelectOption" },
  options: {
    value: asModel(),
    // React's name for them, kept: a consumer gives the options of a select.
    items: from(prop("options")),
    grouped: asProp(),
    label: asProp(),
    max: asProp(),
    creatable: asProp(),
    onCreate: asProp(),
    disabled: asProp(),
    loading: asProp(),
    loop: asProp({ default: false }),
    filter: omit(
      "The search narrows the options by their label (Core's `labelContains`), as React's multi-select does; no filter of the owner's is offered.",
    ),
    onOpenChange: omit("The list's state is its own: no owner holds it."),
    closedContent: fixed("unmounted", "The list is rendered only while open."),
  },
  parts: {
    MultiSelect: {
      tag: "div",
      part: "root",
      class: ["wui-multi-select"],
      props: {
        options: {
          type: { core: "readonly MultiSelectOption[]" },
          required: true,
          description:
            "The options to choose from; with `grouped`, each listed under its `group`'s heading.",
        },
        ...formValueProps,
        placeholder: {
          type: "string",
          description:
            "What the combobox reads while nothing is chosen. Default: the strings table's.",
        },
        selectAll: {
          type: "boolean",
          description:
            "Offers a first option that chooses every enabled option, or none once all are chosen.",
        },
      },
      effects: [formAnchorEffect(call("getValue"))],
      children: [
        el("div", {
          ref: "container",
          children: [
            el("div", {
              part: "trigger",
              ref: "trigger",
              class: ["wui-multi-select__trigger"],
              validity: formValidity(prop("name"), {
                ...rootNaming,
                "aria-label": fallback(prop("label"), attr("aria-label")),
              }),
              children: [
                when(
                  not(empty(call("getValue"))),
                  [
                    each(
                      call("getValue"),
                      "chosen",
                      [
                        el("span", {
                          part: "value",
                          args: [item("chosen")],
                          class: ["wui-multi-select__tag"],
                          children: [
                            text(call("labelOf", item("chosen"))),
                            el("button", {
                              part: "valueRemove",
                              args: [item("chosen")],
                              class: ["wui-multi-select__tag-remove"],
                              children: ["×"],
                            }),
                          ],
                        }),
                      ],
                      item("chosen"),
                    ),
                  ],
                  [
                    el("span", {
                      class: ["wui-multi-select__placeholder"],
                      children: [
                        text(fallback(prop("placeholder"), string("multiSelect", "placeholder"))),
                      ],
                    }),
                  ],
                ),
              ],
            }),
            when(call("isOpen"), [use("MultiSelectList")]),
          ],
        }),
        formValues("multi-select", call("getValue"), prop("disabled")),
        // As React's: the form knows the values by an unnamed input that speaks for the trigger.
        formAnchor("multi-select", {
          value: call("getValue"),
          control: get(get(call("getTriggerProps"), "attributes"), "id"),
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
          // A reset brings back the first choices.
          reset: call("syncValue", fallback(prop("defaultValue"), list())),
        }),
      ],
    },
    MultiSelectList: {
      description:
        "The open list, which the multi-select renders itself: its search field, then the listbox of options.",
      tag: "div",
      class: ["wui-multi-select__dropdown"],
      ref: "dropdown",
      // The combobox and its values are the multi-select's own: a press on them is not outside.
      outsidePress: [element("container")],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          fromRoot: true,
          description:
            "Called when a press lands outside the list and the multi-select control. Call `event.preventDefault()` to keep it open.",
        },
      },
      layer: {
        anchor: element("trigger"),
        offset: 4,
        matchWidth: true,
        dismiss: method("close"),
      },
      // The loading status is rendered empty, and says its words a frame later.
      effects: [
        {
          while: rootProp("loading"),
          run: core("sayInRegion", element("status"), string("multiSelect", "loading")),
        },
      ],
      children: [
        // The search field sits beside the listbox, not in it: a listbox holds options.
        el("input", {
          part: "input",
          class: ["wui-multi-select__search"],
          attrs: { placeholder: string("multiSelect", "searchPlaceholder") },
          on: { input: call("setInputValue", targetValue) },
          children: [],
        }),
        // The loading status sits beside the listbox, not in it: a listbox holds options only.
        when(rootProp("loading"), [
          el("div", {
            class: ["wui-multi-select__loading"],
            children: [
              el("span", {
                attrs: { "aria-hidden": "true" },
                children: [
                  use("Spinner", { props: { size: "sm", label: "" } }),
                  text(string("multiSelect", "loading")),
                ],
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
        el("div", {
          part: "content",
          attrs: { "aria-label": rootProp("label") },
          // A press on an option keeps focus where it is: on the combobox, or in the search.
          on: { mousedown: preventDefault },
          children: [
            when(not(rootProp("loading")), [
              when(rootProp("selectAll"), [
                el("div", {
                  part: "selectAll",
                  class: ["wui-multi-select__option", "wui-multi-select__option--all"],
                  children: [text(call("getSelectAllText"))],
                }),
              ]),
              // Group by group, each under its heading; one group with none while not grouped.
              each(
                call("getGroups"),
                "group",
                [
                  when(get(item("group"), "label"), [
                    el("div", {
                      part: "groupLabel",
                      class: ["wui-multi-select__group"],
                      children: [text(get(item("group"), "label"))],
                    }),
                  ]),
                  each(
                    get(item("group"), "items"),
                    "entry",
                    [
                      el("div", {
                        part: "item",
                        args: [get(item("entry"), "index")],
                        class: ["wui-multi-select__option"],
                        children: [text(get(get(item("entry"), "item"), "label"))],
                      }),
                    ],
                    get(get(item("entry"), "item"), "value"),
                  ),
                ],
                fallback(get(item("group"), "label"), "__ungrouped"),
              ),
              when(call("canCreate"), [
                el("div", {
                  part: "create",
                  class: ["wui-multi-select__option", "wui-multi-select__option--create"],
                  children: [text(call("getCreateText"))],
                }),
              ]),
            ]),
          ],
        }),
      ],
    },
  },
});
