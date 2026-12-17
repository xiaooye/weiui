"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useAccessibleNameRef } from "../../hooks/use-diagnostics";
import { domProps } from "../../utils/dom-props";
import { Slot } from "../../utils/slot";
import { useMenuContext } from "./MenuContext";

export interface MenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export function MenuTrigger({ children, asChild, ...props }: MenuTriggerProps) {
  const { controller, triggerRef } = useMenuContext();
  const nameRef = useAccessibleNameRef<HTMLButtonElement>("MenuTrigger", asChild, triggerRef);
  const dom = domProps(controller.getTriggerProps(), props);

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
