"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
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
  const dom = domProps(controller.getTriggerProps(), props);

  return asChild ? (
    <Slot ref={triggerRef} {...dom}>
      {children}
    </Slot>
  ) : (
    <button ref={triggerRef} {...dom}>
      {children}
    </button>
  );
}
