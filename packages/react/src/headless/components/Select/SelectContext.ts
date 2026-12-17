import type { SelectController } from "@weiui/core";
import { createContext, useContext } from "react";
import type { ListboxOptions } from "../../hooks/use-listbox-items";

/**
 * A new object on every render of the select, so that every part under it renders again and reads
 * the controller afresh.
 */
export interface SelectContextValue {
  controller: SelectController;
  /** The options rendered in the list, for Core's collection. */
  options: ListboxOptions;
}

export const SelectContext = createContext<SelectContextValue | null>(null);

export function useSelectContext(): SelectContextValue {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error("Select components must be used within <Select>");
  return ctx;
}
