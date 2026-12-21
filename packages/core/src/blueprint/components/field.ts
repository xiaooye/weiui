/*
 * A label, a control and what the field says of it. The field holds no state of its own: what it
 * says is what its owner says, else what its `Form` finds for its `name`, else what its own check
 * of `validate` finds. The control wires itself to it: Input, Checkbox and Switch read their field
 * (`context("Field")`); a composite control (Select, DatePicker, Slider …) takes its validity and
 * its name from it through `formValidity`; any other control is wired by `FieldControl`.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  context,
  core,
  el,
  from,
  get,
  has,
  not,
  omit,
  prop,
  provided,
  slot,
  string,
  text,
  when,
} from "../format";

const status = (key: string) => get(call("getStatus"), key);

export const field = blueprint({
  name: "Field",
  controller: "Field",
  options: {
    error: asProp(),
    success: asProp(),
    validating: asProp(),
    required: asProp(),
    disabled: asProp(),
    // Whether the consumer wrote a FieldDescription: it then describes the control.
    hasDescription: from(has("FieldDescription")),
    // Whether the consumer wrote a FieldLabel: it then names a control no `<label for>` can name.
    labelled: from(has("FieldLabel")),
    // In a form, the form says how many problems there are, once: the field's error is no alert.
    announceError: omit("Core's default: no alert while the field is in a form, which announces."),
    form: from(context("Form")),
    name: asProp(),
    validate: asProp(),
    strings: from(provided("strings", "form")),
    locale: from(provided("locale")),
  },
  parts: {
    Field: {
      childrenDescription:
        "FieldLabel, FieldControl, FieldDescription and validation content for the field.",
      tag: "div",
      part: "root",
      class: ["wui-field"],
      // The field's check joins its form's, or runs on its own: again as its `name` changes.
      effects: [{ follows: prop("name"), run: call("connect") }],
      children: [
        slot(),
        when(status("hasError"), [
          el("p", {
            part: "error",
            class: ["wui-field__error"],
            children: [text(get(call("getStatus"), "error"))],
          }),
        ]),
        when(and(not(status("hasError")), status("hasSuccessMessage")), [
          el("p", {
            part: "success",
            class: ["wui-field__success"],
            children: [text(core("messageOf", prop("success")))],
          }),
        ]),
        when(status("validating"), [
          el("p", {
            part: "validating",
            class: ["wui-field__validating"],
            children: [text(string("field", "validating"))],
          }),
        ]),
      ],
    },
    FieldLabel: {
      childrenDescription: "Visible label associated with the field's control.",
      tag: "label",
      part: "label",
      class: ["wui-label"],
      children: [
        slot(),
        when(status("required"), [
          el("span", { part: "required", class: ["wui-label__required"], children: ["*"] }),
        ]),
      ],
    },
    FieldDescription: {
      childrenDescription: "Supporting text linked to the field's control.",
      tag: "p",
      part: "description",
      class: ["wui-field__description"],
    },
    FieldControl: {
      childrenDescription: "Form control or controls associated with the enclosing field.",
      description:
        "Wires its single child, a control of any kind, to the field: its ID, what describes it, its validity, disabled and required state. What the child says of itself stands.",
      tag: "div",
      part: "control",
      method: "getControlWrapperProps",
      children: [el({ child: true }, { part: "control", method: "getControlProps" })],
    },
  },
});
