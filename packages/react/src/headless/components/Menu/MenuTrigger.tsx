"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useMenuContext } from "./MenuContext";

export interface MenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function MenuTrigger({ children, ...props }: MenuTriggerProps) {
  const { controller, triggerRef } = useMenuContext();

  return (
    <button ref={triggerRef} {...domProps(controller.getTriggerProps(), props)}>
      {children}
    </button>
  );
}
