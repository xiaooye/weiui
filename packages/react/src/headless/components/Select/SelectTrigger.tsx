"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";

export interface SelectTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function SelectTrigger({ children, ...props }: SelectTriggerProps) {
  const { controller, triggerRef } = useSelectContext();

  return (
    <button ref={triggerRef} {...domProps(controller.getTriggerProps(), props)}>
      {children}
    </button>
  );
}
