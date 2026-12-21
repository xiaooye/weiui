import type { SelectController } from "@weiui/core";
import { createContext, type RefObject, useContext } from "react";
import type { ListboxOptions } from "../../hooks/use-listbox-items";
import { requireRoot } from "../../utils/diagnostics";

/**
 * A new object on every render of the select, so that every part under it renders again and reads
 * the controller afresh.
 */
export interface SelectContextValue {
  controller: SelectController;
  /** The options rendered in the list, for Core's collection. */
  options: ListboxOptions;
  /** The trigger, which a press on is not a press outside the list. */
  triggerRef: RefObject<HTMLButtonElement | null>;
  /**
   * What the declared items read, by value, found among the children as the select renders: the
   * list's own items are not rendered while it is closed, yet a chosen value is shown by its text.
   */
  declaredLabels: ReadonlyMap<string, string>;
  /** The value that is chosen now. */
  value: string;
  /** The name the value is submitted under, which the form's errors are keyed by. */
  name?: string;
}

export const SelectContext = createContext<SelectContextValue | null>(null);

export function useSelectContext(): SelectContextValue {
  const ctx = useContext(SelectContext);
  return requireRoot(ctx, "Select");
}
