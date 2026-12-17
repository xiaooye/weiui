"use client";
import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { useCollectOptions } from "../../hooks/use-listbox-items";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { useReturnFocus } from "../../hooks/use-return-focus";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";

export interface SelectContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function SelectContent({ children, ...props }: SelectContentProps) {
  const { controller, options, triggerRef } = useSelectContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const isOpen = controller.isOpen();

  // The trigger's own click toggles the list: a press on it is not one outside.
  useOutsidePress([contentRef, triggerRef], controller, isOpen);
  useReturnFocus(isOpen, contentRef, triggerRef);
  useCollectOptions(contentRef, options, "select", controller.syncItems);

  // The list takes focus as it opens, so that its keys reach it.
  useEffect(() => {
    if (isOpen && contentRef.current) contentRef.current.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div ref={contentRef} tabIndex={-1} {...domProps(controller.getContentProps(), props)}>
      {children}
    </div>
  );
}
