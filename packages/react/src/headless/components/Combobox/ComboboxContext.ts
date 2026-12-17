import type { ComboboxController } from "@weiui/core";
import { createContext, useContext } from "react";
import type { ListboxOptions } from "../../hooks/use-listbox-items";

/**
 * A new object on every render of the combobox, so that every part under it renders again and
 * reads the controller afresh.
 */
export interface ComboboxContextValue {
  controller: ComboboxController;
  /** The options rendered in the list, for Core's collection. */
  options: ListboxOptions;
}

export const ComboboxContext = createContext<ComboboxContextValue | null>(null);

export function useComboboxContext(): ComboboxContextValue {
  const ctx = useContext(ComboboxContext);
  if (!ctx) throw new Error("Combobox components must be used within <Combobox>");
  return ctx;
}
