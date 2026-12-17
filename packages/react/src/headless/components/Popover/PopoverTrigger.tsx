"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { usePopoverContext } from "./PopoverContext";

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function PopoverTrigger({ children, ...props }: PopoverTriggerProps) {
  const { controller, refs } = usePopoverContext();

  return (
    <button
      ref={refs.setReference}
      {...domProps(controller.getTriggerProps(), { type: "button" as const, ...props })}
    >
      {children}
    </button>
  );
}
