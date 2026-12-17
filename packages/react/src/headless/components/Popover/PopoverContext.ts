import type { UseFloatingReturn } from "@floating-ui/react";
import type { PopoverController } from "@weiui/core";
import { type CSSProperties, createContext, useContext } from "react";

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
  if (!ctx) throw new Error("Popover components must be used within <Popover>");
  return ctx;
}
