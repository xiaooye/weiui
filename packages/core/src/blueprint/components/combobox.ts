import {
  asModel,
  asProp,
  blueprint,
  call,
  element,
  empty,
  fixed,
  labelOf,
  math,
  method,
  model,
  omit,
  preventDefault,
  prop,
  rootProp,
  slot,
  targetValue,
} from "../format";
import { formValidity } from "./form-values";
import { formProps, hiddenInput, listboxItem, partNaming } from "./shared";

export const combobox = blueprint({
  name: "Combobox",
  controller: "Combobox",
  options: {
    value: asModel(),
    inputValue: asModel(),
    // Open or closed: its own, or held by its owner (`v-model:open`, `open` / `onOpenChange`).
    open: asModel({ current: call("isOpen") }),
    openOnFocus: asProp({ default: true }),
    autoHighlight: asProp(),
    loop: asProp(),
    disabled: asProp(),
    closedContent: fixed("unmounted", "The list is rendered only while open."),
    items: omit("Declared by the ComboboxItem parts the consumer renders (`collect`)."),
    // Narrows the items to the text in the field (`labelContains`); without one, the consumer
    // narrows what it renders.
    filter: asProp(),
    allowCustomValue: omit(
      "A typed value that is no option needs a form value no part carries yet.",
    ),
    loading: omit("The loading part is not rendered (see `unrendered`)."),
    component: omit("Autocomplete's, which builds on the combobox's controller."),
  },
  parts: {
    Combobox: {
      tag: "div",
      part: "root",
      class: ["wui-combobox"],
      props: formProps,
      // The options as declared now, before any part. The first ones also seed the field's text
      // with the label of the value chosen at first (Core's `syncItems`).
      collect: { parts: ["ComboboxItem"], into: "syncItems", by: "declared" },
      children: [
        slot({
          scope: { value: model("value"), inputValue: model("inputValue"), open: call("isOpen") },
        }),
        hiddenInput,
      ],
    },
    ComboboxInput: {
      tag: "input",
      part: "input",
      class: ["wui-combobox__input"],
      ref: "input",
      defaults: { type: "text" },
      on: { input: call("setInputValue", targetValue) },
      // Where a person, and assistive technology, meet the control: its field's verdict and what
      // describes it show there, or its form's verdict for the value's name.
      validity: formValidity(rootProp("name"), partNaming),
      children: [],
    },
    ComboboxContent: {
      childrenDescription: "Choice items and empty-state content within the popup.",
      tag: "div",
      part: "content",
      class: ["wui-combobox__content"],
      // Named as the field is named, never by the text in it.
      args: [labelOf(element("input"))],
      when: call("isOpen"),
      outsidePress: [element("input")],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the list and its field. Call `event.preventDefault()` to keep it open.",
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
    },
    ComboboxItem: {
      childrenDescription: "Visible label and supporting content of the choice.",
      ...listboxItem("combobox"),
      // An option the filter leaves out is not shown.
      when: math(">=", call("indexOf", prop("value")), 0),
    },
    ComboboxEmpty: {
      childrenDescription: "Message shown when there are no matching choices.",
      description: "What the list shows while no option is left in it.",
      tag: "div",
      part: "empty",
      class: ["wui-combobox__empty"],
      when: empty(call("getItems")),
    },
  },
  unrendered: {
    trigger: "The field opens the list itself; no runtime renders a separate trigger yet.",
    clearTrigger: "No runtime renders the combobox's clear button yet.",
    loading: "No runtime renders the combobox's loading state yet.",
  },
});
