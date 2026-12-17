import { type CSSProperties, useRef } from "react";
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
}

/**
 * How a component that is not a native control puts its value in a form: hidden inputs that carry
 * it (one entry for each value of a list), a visually hidden native input that makes the form
 * invalid while a required value is missing (a hidden input is never validated), and the form's
 * reset heard.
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
}: FormValueProps) {
  const anchor = useRef<HTMLInputElement>(null);
  useFormReset(anchor, () => onReset?.(), form);
  if (name === undefined && !required) return null;

  const values = typeof value === "string" ? [value] : value;
  const mark = { "data-wui-component": component, "data-part": "hiddenInput" } as const;
  return (
    <>
      {name !== undefined &&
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
        data-required={required ? "" : undefined}
        type={required ? "text" : "hidden"}
        form={form}
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
        required={required}
        disabled={disabled}
        value={empty ? "" : typeof value === "string" ? value : value.join(",")}
        onChange={keepTyped}
        style={required ? VISUALLY_HIDDEN : undefined}
      />
    </>
  );
}
