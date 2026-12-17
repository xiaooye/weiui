import type { UseFloatingReturn } from "@floating-ui/react";
import type { PopoverController } from "@weiui/core";
import { type CSSProperties, createContext, useContext } from "react";
import { requireRoot } from "../../utils/diagnostics";

/**
 * A new object on every render of the popover, so that every part under it renders again and
 * reads the controller afresh.
 */
export interface PopoverContextValue {
  controller: PopoverController;
  refs: UseFloatingReturn["refs"];
  floatingStyles: CSSProperties;
}

export const PopoverContext = createContext<PopoverContextValue | null>(null);

export function usePopoverContext(): PopoverContextValue {
  const ctx = useContext(PopoverContext);
  return requireRoot(ctx, "Popover");
}
