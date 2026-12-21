"use client";
import { autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/react";
import type { ReactNode } from "react";
import { TooltipContext } from "./TooltipContext";
import { useTooltip } from "./use-tooltip";

export interface TooltipProps {
  children: ReactNode;
  /** Milliseconds between hover or focus and the opening. @default 0 */
  openDelay?: number;
}

export function Tooltip({ children, openDelay = 0 }: TooltipProps) {
  const controller = useTooltip({ openDelay });
  const { refs, floatingStyles } = useFloating({
    open: controller.isOpen(),
    placement: "top",
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  return (
    <TooltipContext.Provider value={{ controller, refs, floatingStyles }}>
      {children}
    </TooltipContext.Provider>
  );
}
