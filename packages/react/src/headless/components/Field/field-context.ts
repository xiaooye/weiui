import type { FieldController } from "@weiui/core";
import { createContext, useContext } from "react";

/** What a field says about its control, for the controls that wire themselves to it. */
export interface FieldContextValue {
  fieldId: string;
  descriptionId: string;
  errorId: string;
  successId: string;
  hasDescription: boolean;
  hasError: boolean;
  hasSuccess: boolean;
  required: boolean;
  disabled: boolean;
  validating: boolean;
}

/** The enclosing field's state: a new value each time the field renders. */
export const FieldContext = createContext<FieldContextValue | null>(null);

/** The enclosing field's controller, which holds no state and never changes. */
export const FieldControllerContext = createContext<FieldController | null>(null);

/** What a field tells the controls inside it, read from its controller as it renders. */
export function fieldContextValue(field: FieldController): FieldContextValue {
  const ids = field.getIds();
  const status = field.getStatus();
  return {
    fieldId: ids.control,
    descriptionId: ids.description,
    errorId: ids.error,
    successId: ids.success,
    hasDescription: status.hasDescription,
    hasError: status.hasError,
    hasSuccess: status.hasSuccess,
    required: status.required,
    disabled: status.disabled,
    validating: status.validating,
  };
}

/**
 * The controller of the enclosing field, for the controls that wire themselves to it. The
 * controller never changes; reading the field's context renders the control again as the field
 * does (an error found by validation).
 */
export function useFieldController(): FieldController | null {
  useContext(FieldContext);
  return useContext(FieldControllerContext);
}
