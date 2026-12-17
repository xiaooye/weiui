"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { Slot } from "../../utils/slot";
import { usePopoverContext } from "./PopoverContext";

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export function PopoverTrigger({ children, asChild, ...props }: PopoverTriggerProps) {
  const { controller, refs } = usePopoverContext();
  const dom = domProps(controller.getTriggerProps(), { type: "button" as const, ...props });

  return asChild ? (
    <Slot ref={refs.setReference} {...dom}>
      {children}
    </Slot>
  ) : (
    <button ref={refs.setReference} {...dom}>
      {children}
    </button>
  );
}
