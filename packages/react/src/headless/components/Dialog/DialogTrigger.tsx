"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useDialogContext } from "./DialogContext";

export interface DialogTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function DialogTrigger({ children, ...props }: DialogTriggerProps) {
  const { controller } = useDialogContext();
  return (
    <button {...domProps(controller.getTriggerProps(), { type: "button" as const, ...props })}>
      {children}
    </button>
  );
}
