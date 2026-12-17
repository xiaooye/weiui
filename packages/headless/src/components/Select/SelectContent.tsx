"use client";
import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { Keys } from "../../utils/keyboard";
import { useSelectContext } from "./SelectContext";

export interface SelectContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function SelectContent({ children, onKeyDown, ...props }: SelectContentProps) {
  const { isOpen, onClose, listboxId, triggerId } = useSelectContext();
  const contentRef = useRef<HTMLDivElement>(null);

  useOutsideClick(contentRef, onClose, isOpen);

  useEffect(() => {
    if (isOpen && contentRef.current) contentRef.current.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={contentRef}
      id={listboxId}
      role="listbox"
      aria-labelledby={triggerId}
      tabIndex={-1}
      data-wui-component="select"
      data-part="content"
      data-state="open"
      onKeyDown={(e) => {
        if (e.key === Keys.Escape) {
          e.preventDefault();
          onClose();
        }
        onKeyDown?.(e);
      }}
      {...props}
    >
      {children}
    </div>
  );
}
