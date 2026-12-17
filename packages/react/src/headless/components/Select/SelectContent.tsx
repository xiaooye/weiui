"use client";
import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { useCollectOptions } from "../../hooks/use-listbox-items";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";

export interface SelectContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function SelectContent({ children, ...props }: SelectContentProps) {
  const { controller, options } = useSelectContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const isOpen = controller.isOpen();

  useOutsidePress(contentRef, controller, isOpen);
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
