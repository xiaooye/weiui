import {
  createFieldController,
  type FieldController,
  type FormValidationController,
  type StandardSchemaV1,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseFieldOptions {
  /** The field's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The error message. */
  error?: string;
  /** `true`, or a message. */
  success?: boolean | string;
  validating?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** The field renders a description. */
  hasDescription?: boolean;
  /** The field renders a label: it names a control that is not a native one. */
  labelled?: boolean;
  /** The error interrupts as it appears (`role="alert"`); by default, while no form announces it. */
  announceError?: boolean;
  /** The form it is checked by, whose errors for its `name` it shows. */
  form?: FormValidationController<unknown> | null;
  /** The `name` of its control: what its form's values and errors are keyed by. */
  name?: string;
  /** A check of its own, while no form checks it: on blur first, then as it changes. */
  validate?: StandardSchemaV1;
}

/**
 * Core's field, bound to the calling component: it renders again as its own check finds (a field
 * with `validate` and no form); the controller reads the options of the latest render, and the
 * provider's `form` strings and locale. The owner calls `connect()` once on the page (and again as
 * `name` changes), to register with the form or its own check.
 */
export function useField(options: UseFieldOptions): FieldController {
  const generatedId = useId("field");
  const latest = useLatest(options);
  const text = useLocalizedOptions("form");
  const [controller] = useCoreController(() =>
    createFieldController({
      ...text,
      id: options.id ?? generatedId,
      error: () => latest.current.error,
      success: () => latest.current.success,
      validating: () => latest.current.validating ?? false,
      required: () => latest.current.required ?? false,
      disabled: () => latest.current.disabled ?? false,
      hasDescription: () => latest.current.hasDescription ?? false,
      labelled: () => latest.current.labelled ?? false,
      announceError: () => latest.current.announceError,
      form: () => latest.current.form,
      name: () => latest.current.name,
      validate: () => latest.current.validate,
    }),
  );
  return controller;
}
