/*
 * How a component whose value is a list (a multi-select's choices, a transfer's target values)
 * puts it in a form: one hidden input of its name for each value, in order, while it has a name.
 * Pieces of blueprints, not a blueprint.
 */
import {
  context,
  core,
  defined,
  type EffectSpec,
  type Expr,
  each,
  el,
  element,
  ifElse,
  item,
  type Node,
  none,
  prop,
  when,
} from "../format";

/** The props of a root whose values a form carries, under `name`. */
export const formValueProps = {
  name: {
    type: "string",
    description: "The name each value is submitted under with a form: a hidden input carries each.",
  },
  form: {
    type: "string",
    description: "The ID of the form the values are submitted with, when not the one it is in.",
  },
  required: { type: "boolean", description: "The form is invalid while no value is chosen." },
} as const;

/**
 * One hidden input for each of `values`, marked as `component`'s `hiddenInput` part, while the root
 * has a `name`; while `disabled` holds they are left out of the submission.
 */
export const formValues = (component: string, values: Expr, disabled: Expr = false): Node =>
  when(defined(prop("name")), [
    each(
      values,
      "entry",
      [
        el("input", {
          attrs: {
            "data-wui-component": component,
            "data-part": "hiddenInput",
            type: "hidden",
            name: prop("name"),
            form: prop("form"),
            value: item("entry"),
            disabled,
            "data-required": ifElse(prop("required"), "", none),
            "aria-hidden": "true",
          },
          children: [],
        }),
      ],
      item("entry"),
    ),
  ]);

/**
 * The unnamed input through which a composite control's value (a select's, a radio group's) takes
 * part in its form, as React's `FormValue` does: it speaks for `name` (`data-wui-name`) and for
 * the element a person uses (`control`, which a failed submit focuses and an error summary links
 * to); while the value is `required` it is a visually hidden text input the form finds missing; a
 * reset of the form calls `reset`. With `formAnchorEffect`, it tells the form of each change.
 */
export const formAnchor = (
  component: string,
  spec: {
    readonly value: Expr;
    readonly control: Expr;
    readonly required?: Expr;
    readonly disabled?: Expr;
    readonly reset?: Expr;
    /** The ID of the form it belongs to, when not the one it sits in. */
    readonly form?: Expr;
  },
): Node =>
  el("input", {
    ref: "formAnchor",
    // A value that can be required is a text input the form finds missing while it is empty.
    ...(spec.required === undefined
      ? {}
      : { class: [{ class: "wui-sr-only", when: spec.required }] }),
    attrs: {
      "data-wui-component": component,
      "data-part": "hiddenInput",
      "data-wui-name": prop("name"),
      "data-wui-control": spec.control,
      ...(spec.required === undefined
        ? { type: "hidden" }
        : {
            "data-required": ifElse(spec.required, "", none),
            type: ifElse(spec.required, "text", "hidden"),
          }),
      ...(spec.form === undefined ? {} : { form: spec.form }),
      tabindex: "-1",
      "aria-hidden": "true",
      autocomplete: "off",
      ...(spec.required === undefined ? {} : { required: spec.required }),
      disabled: spec.disabled ?? false,
      value: spec.value,
    },
    ...(spec.reset === undefined ? {} : { formReset: spec.reset }),
    children: [],
  });

/** Tells the form of each change of `value`, as a native control's own `input` event would. */
export const formAnchorEffect = (value: Expr): EffectSpec => ({
  follows: value,
  run: core("announceFormValue", element("formAnchor")),
});

/**
 * The validity the element a person uses of a composite control shows: its field's, else whether
 * its form found the value of `name` invalid.
 */
export const formValidity = (name: Expr, naming?: Readonly<Record<string, Expr>>) => ({
  ...(naming && { naming }),
  field: context("Field"),
  invalid: core("formFieldInvalid", context("Form"), name),
});
