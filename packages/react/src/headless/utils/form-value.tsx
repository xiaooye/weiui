import { announceFormValue, FORM_CONTROL_ATTRIBUTE, FORM_NAME_ATTRIBUTE } from "@weiui/core";
import { type CSSProperties, useEffect, useRef } from "react";
import { useFormReset } from "../hooks/use-form-reset";
import { keepTyped } from "./keep-typed";

const VISUALLY_HIDDEN: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  opacity: 0,
  pointerEvents: "none",
};

export interface FormValueProps {
  /** The component whose value this is, for the `data-wui-component` mark. */
  component: string;
  /** The field's name; without one nothing is submitted. */
  name?: string;
  /** The ID of the form it belongs to, when not the one it sits in. */
  form?: string;
  /** What is submitted: one value, or one entry of the same name for each of a list (none for none). */
  value: string | readonly string[];
  /** The value is needed for the form to be valid. */
  required?: boolean;
  disabled?: boolean;
  /** The value counts as none for `required`, however it is written (a rating of 0). */
  empty?: boolean;
  /** Called when the form is reset: the component puts its own state back. */
  onReset?: () => void;
  /**
   * The ID of the element a person uses — the trigger, the field, the group — which a failed
   * submit focuses and an error summary links to, instead of these hidden inputs.
   */
  control?: string;
  /**
   * Whether these inputs submit the value. Off for a component whose own native inputs submit it
   * (radios, a file input): the value is then only checked and announced here. @default true
   */
  submitted?: boolean;
}

/**
 * How a component that is not a native control puts its value in a form: hidden inputs that carry
 * it (one entry for each value of a list), a visually hidden native input that makes the form
 * invalid while a required value is missing (a hidden input is never validated), and the form's
 * reset heard. That input also tells the form, and a field, of each change of the value — as a
 * native control's own `input` event would — so that an error leaves as soon as it is fixed.
 */
export function FormValue({
  component,
  name,
  form,
  value,
  required,
  disabled,
  empty,
  onReset,
  control,
  submitted = true,
}: FormValueProps) {
  const anchor = useRef<HTMLInputElement>(null);
  useFormReset(anchor, () => onReset?.(), form);
  const values = typeof value === "string" ? [value] : value;
  const written = empty ? "" : values.join(",");
  // Each change after the first rendering, once the inputs hold it.
  const announced = useRef(written);
  useEffect(() => {
    if (announced.current === written) return;
    announced.current = written;
    announceFormValue(anchor.current);
  }, [written]);

  const mark = { "data-wui-component": component, "data-part": "hiddenInput" } as const;
  return (
    <>
      {name !== undefined &&
        submitted &&
        values.map((entry) => (
          <input
            key={entry}
            {...mark}
            type="hidden"
            name={name}
            form={form}
            value={entry}
            disabled={disabled}
          />
        ))}
      {/* Unnamed: it takes no part in the submission, it is the form's way of knowing. */}
      <input
        ref={anchor}
        {...mark}
        {...{ [FORM_NAME_ATTRIBUTE]: name, [FORM_CONTROL_ATTRIBUTE]: control }}
        data-required={required ? "" : undefined}
        type={required ? "text" : "hidden"}
        form={form}
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
        required={required}
        disabled={disabled}
        value={written}
        onChange={keepTyped}
        style={required ? VISUALLY_HIDDEN : undefined}
      />
    </>
  );
}
