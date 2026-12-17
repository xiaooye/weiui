"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useDialogContext } from "./DialogContext";

export interface DialogCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function DialogClose({ children, ...props }: DialogCloseProps) {
  const { controller } = useDialogContext();
  // Its children name the button.
  return (
    <button {...domProps(controller.getCloseProps({ label: null }), props)}>{children}</button>
  );
}
