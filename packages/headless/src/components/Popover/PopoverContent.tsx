"use client";
import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
import { useFocusTrap } from "../../hooks/use-focus-trap";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { getFirstFocusable } from "../../utils/focus";
import { usePopoverContext } from "./PopoverContext";

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function PopoverContent({ children, onKeyDown, ...props }: PopoverContentProps) {
  const { isOpen, onClose, popoverId, refs, floatingStyles } = usePopoverContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const setRefs = (el: HTMLDivElement | null) => {
    (contentRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    refs.setFloating(el);
  };

  useFocusTrap(contentRef, isOpen);
  useOutsideClick(contentRef, onClose, isOpen);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      const firstFocusable = contentRef.current && getFirstFocusable(contentRef.current);
      if (firstFocusable) firstFocusable.focus();
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    <div
      ref={setRefs}
      id={popoverId}
      style={floatingStyles}
      data-wui-component="popover"
      data-part="content"
      data-state="open"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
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
