"use client";
import type { ReactNode } from "react";
import { useTooltipContext } from "./TooltipContext";
import { TooltipTriggerElement } from "./TooltipTriggerElement";

export interface TooltipTriggerProps {
  children: ReactNode;
}

export function TooltipTrigger({ children }: TooltipTriggerProps) {
  const { controller, refs } = useTooltipContext();
  return (
    <TooltipTriggerElement controller={controller} setReference={refs.setReference}>
      {children}
    </TooltipTriggerElement>
  );
}
