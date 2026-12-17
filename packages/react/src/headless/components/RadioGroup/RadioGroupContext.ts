import type { RadioGroupController } from "@weiui/core";
import { createContext, useContext } from "react";

/**
 * A new object on every render of the group, so that every item under it renders again and reads
 * the controller afresh.
 */
export interface RadioGroupContextValue {
  controller: RadioGroupController;
}

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export function useRadioGroupContext(): RadioGroupContextValue {
  const ctx = useContext(RadioGroupContext);
  if (!ctx) throw new Error("RadioGroupItem must be used within RadioGroup");
  return ctx;
}
