"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useAccessibleNameRef } from "../../hooks/use-diagnostics";
import { domProps } from "../../utils/dom-props";
import { usePopoverContext } from "./PopoverContext";

export interface PopoverCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function PopoverClose({ children, ...props }: PopoverCloseProps) {
  const { controller } = usePopoverContext();
  const nameRef = useAccessibleNameRef<HTMLButtonElement>("PopoverClose", false);
  // Its children name the button.
  return (
    <button ref={nameRef} {...domProps(controller.getCloseProps({ label: null }), props)}>
      {children}
    </button>
  );
}
