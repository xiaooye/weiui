"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useDialogContext } from "./DialogContext";

export interface DialogCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function DialogClose({ children, onClick, ...props }: DialogCloseProps) {
  const { onClose } = useDialogContext();
  return (
    <button
      type="button"
      data-wui-component="dialog"
      data-part="close"
      onClick={(e) => {
        onClose();
        onClick?.(e);
      }}
      {...props}
    >
      {children}
    </button>
  );
}
