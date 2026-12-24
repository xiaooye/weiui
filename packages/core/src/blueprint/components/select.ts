import {
  asModel,
  asProp,
  blueprint,
  call,
  element,
  fallback,
  fixed,
  get,
  labelOf,
  method,
  model,
  not,
  or,
  preventDefault,
  prop,
  provided,
  rootProp,
  slot,
  text,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";
import { formProps, hiddenInput, listboxItem, partNaming } from "./shared";

/** The trigger's ID: what a failed submit focuses, and an error summary links to. */
const triggerId = get(get(call("getTriggerProps"), "attributes"), "id");

export const select = blueprint({
  name: "Select",
  controller: "Select",
  options: {
    value: asModel(),
    // Open or closed: its own, or held by its owner (`v-model:open`, `open` / `onOpenChange`).
    open: asModel({ current: call("isOpen") }),
    closedContent: fixed("unmounted", "The list is rendered only while open."),
    loop: asProp(),
  },
  parts: {
    Select: {
      childrenDescription:
        "SelectTrigger, SelectContent and choice items, or a render function receiving the selected value and open state.",
      tag: "div",
      part: "root",
      class: ["wui-select"],
      props: {
        ...formProps,
        disabled: { type: "boolean" },
      },
      // The value takes part in its form: its check, its reset, and each change told.
      effects: [formAnchorEffect(fallback(model("value"), ""))],
      // The options as declared, before any part renders: the trigger reads the chosen one's
      // label while the list is closed, the server included.
      collect: { parts: ["SelectItem"], into: "syncItems", by: "declared" },
      children: [
        slot({ scope: { value: model("value"), open: call("isOpen") } }),
        hiddenInput,
        formAnchor("select", {
          value: fallback(model("value"), ""),
          control: triggerId,
          required: prop("required"),
          disabled: prop("disabled"),
          reset: call("syncValue", fallback(prop("defaultValue"), "")),
          form: prop("form"),
        }),
      ],
    },
    SelectTrigger: {
      childrenDescription:
        "Trigger content, typically SelectValue and a visual affordance for opening the choices.",
      tag: "button",
      part: "trigger",
      class: ["wui-select__trigger"],
      ref: "trigger",
      defaults: { disabled: rootProp("disabled") },
      // Its field's verdict, or its form's for the value's name.
      validity: formValidity(rootProp("name"), partNaming),
    },
    SelectValue: {
      description: "What the trigger reads: the chosen option's label, or the placeholder.",
      tag: "span",
      class: [
        "wui-select__value",
        {
          class: "wui-select__value--placeholder",
          when: not(get(call("getSelectedItem"), "label")),
        },
      ],
      props: {
        placeholder: {
          type: "string",
          optional: true,
          description:
            "What the trigger reads while nothing is chosen. Default: the strings table's.",
        },
      },
      children: [
        text(
          or(
            get(call("getSelectedItem"), "label"),
            fallback(prop("placeholder"), get(provided("strings", "select"), "placeholder")),
          ),
        ),
      ],
    },
    SelectContent: {
      childrenDescription: "Choice items and related contents of the selection popup.",
      tag: "div",
      part: "content",
      class: ["wui-select__content"],
      // Named as the trigger is named, never by the trigger's value.
      args: [labelOf(element("trigger"))],
      when: call("isOpen"),
      outsidePress: [element("trigger")],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          description:
            "Called when a press lands outside the list and its trigger. Call `event.preventDefault()` to keep it open.",
        },
      },
      // In the top layer, below the trigger and at least as wide, where the browser can; measured
      // otherwise.
      layer: {
        anchor: element("trigger"),
        offset: 4,
        matchWidth: true,
        dismiss: method("close"),
      },
      // A press in the list keeps focus where it is: on the trigger, which takes the keys.
      on: { mousedown: preventDefault },
    },
    SelectItem: listboxItem("select"),
  },
});
