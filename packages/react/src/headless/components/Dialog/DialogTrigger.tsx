"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useAccessibleNameRef } from "../../hooks/use-diagnostics";
import { domProps } from "../../utils/dom-props";
import { Slot } from "../../utils/slot";
import { useDialogContext } from "./DialogContext";

export interface DialogTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export function DialogTrigger({ children, asChild, ...props }: DialogTriggerProps) {
  const { controller } = useDialogContext();
  const nameRef = useAccessibleNameRef<HTMLButtonElement>("DialogTrigger", asChild);
  const dom = domProps(controller.getTriggerProps(), { type: "button" as const, ...props });
  return asChild ? (
    <Slot ref={nameRef} {...dom}>
      {children}
    </Slot>
  ) : (
    <button ref={nameRef} {...dom}>
      {children}
    </button>
  );
}
