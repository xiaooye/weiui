import type { FormValidationController, FormValidationState } from "@weiui/core";
import { createContext, useContext, useSyncExternalStore } from "react";

/** The validation of the enclosing form, for its fields and its summary. */
export const FormValidationContext = createContext<FormValidationController<unknown> | null>(null);

/** The validation of the enclosing form, when there is one. */
export function useFormValidationContext(): FormValidationController<unknown> | null {
  return useContext(FormValidationContext);
}

const noSubscription = () => () => {};
const noState = () => undefined;

/**
 * What `validation` holds now, rendering again as it changes: a part that reads it (a field, the
 * summary) is a child its form passes along unchanged, so it subscribes for itself.
 */
export function useFormValidationState(
  validation: FormValidationController<unknown> | null | undefined,
): FormValidationState | undefined {
  return useSyncExternalStore(
    validation?.subscribe ?? noSubscription,
    validation?.getState ?? noState,
    validation?.getState ?? noState,
  );
}
