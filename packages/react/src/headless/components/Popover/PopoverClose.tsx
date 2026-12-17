"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { usePopoverContext } from "./PopoverContext";

export interface PopoverCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function PopoverClose({ children, ...props }: PopoverCloseProps) {
  const { controller } = usePopoverContext();
  // Its children name the button.
  return (
    <button {...domProps(controller.getCloseProps({ label: null }), props)}>{children}</button>
  );
}
