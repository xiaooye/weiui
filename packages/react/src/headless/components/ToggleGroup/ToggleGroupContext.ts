import type { ToggleGroupController } from "@weiui/core";
import { createContext, useContext } from "react";
import { requireRoot } from "../../utils/diagnostics";

/**
 * A new object on every render of the group, so that every item under it renders again and reads
 * the controller afresh.
 */
export interface ToggleGroupContextValue {
  controller: ToggleGroupController;
}

export const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null);

export function useToggleGroupContext(): ToggleGroupContextValue {
  const ctx = useContext(ToggleGroupContext);
  return requireRoot(ctx, "ToggleGroup");
}
