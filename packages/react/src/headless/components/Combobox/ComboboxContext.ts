import type { ComboboxController } from "@weiui/core";
import { createContext, type RefObject, useContext } from "react";
import type { ListboxOptions } from "../../hooks/use-listbox-items";
import { requireRoot } from "../../utils/diagnostics";

/**
 * A new object on every render of the combobox, so that every part under it renders again and
 * reads the controller afresh.
 */
export interface ComboboxContextValue {
  controller: ComboboxController;
  /** The options rendered in the list, for Core's collection. */
  options: ListboxOptions;
  /** The input, which a press on is not a press outside the list. */
  inputRef: RefObject<HTMLInputElement | null>;
}

export const ComboboxContext = createContext<ComboboxContextValue | null>(null);

export function useComboboxContext(): ComboboxContextValue {
  const ctx = useContext(ComboboxContext);
  return requireRoot(ctx, "Combobox");
}
