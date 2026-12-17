"use client";
import { autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/react";
import type { ReactNode } from "react";
import { PopoverContext } from "./PopoverContext";
import { usePopover } from "./use-popover";

export interface PopoverProps {
  children: ReactNode;
}

export function Popover({ children }: PopoverProps) {
  // This layer always keeps focus inside the open content.
  const controller = usePopover({ modal: true });

  const { refs, floatingStyles } = useFloating({
    open: controller.isOpen(),
    placement: "bottom-start",
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  return (
    <PopoverContext.Provider value={{ controller, refs, floatingStyles }}>
      {children}
    </PopoverContext.Provider>
  );
}
