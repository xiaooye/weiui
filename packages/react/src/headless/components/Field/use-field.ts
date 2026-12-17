import { createFieldController, type FieldController } from "@weiui/core";
import { useState } from "react";
import { useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseFieldOptions {
  /** The error message. */
  error?: string;
  /** `true`, or a message. */
  success?: boolean | string;
  validating?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** The field renders a description. */
  hasDescription?: boolean;
}

/**
 * Core's field, bound to the calling component. A field holds no state, so nothing here makes the
 * component render again: the controller reads the options of the latest render.
 */
export function useField(options: UseFieldOptions): FieldController {
  const id = useId("field");
  const latest = useLatest(options);
  const [controller] = useState(() =>
    createFieldController({
      id,
      error: () => latest.current.error,
      success: () => latest.current.success,
      validating: () => latest.current.validating ?? false,
      required: () => latest.current.required ?? false,
      disabled: () => latest.current.disabled ?? false,
      hasDescription: () => latest.current.hasDescription ?? false,
    }),
  );
  return controller;
}
