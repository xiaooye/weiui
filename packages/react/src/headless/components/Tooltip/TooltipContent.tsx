"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useTooltipContext } from "./TooltipContext";

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function TooltipContent({ children, ...props }: TooltipContentProps) {
  const { controller, refs, floatingStyles } = useTooltipContext();

  if (!controller.isOpen()) return null;

  return (
    <div
      ref={refs.setFloating}
      {...domProps(controller.getContentProps(), { style: floatingStyles, ...props })}
    >
      {children}
    </div>
  );
}
