import type { UseFloatingReturn } from "@floating-ui/react";
import type { TooltipController } from "@weiui/core";
import { type CSSProperties, createContext, useContext } from "react";

/**
 * A new object on every render of the tooltip, so that every part under it renders again and
 * reads the controller afresh.
 */
export interface TooltipContextValue {
  controller: TooltipController;
  refs: UseFloatingReturn["refs"];
  floatingStyles: CSSProperties;
}

export const TooltipContext = createContext<TooltipContextValue | null>(null);

export function useTooltipContext(): TooltipContextValue {
  const ctx = useContext(TooltipContext);
  if (!ctx) throw new Error("Tooltip components must be used within <Tooltip>");
  return ctx;
}
