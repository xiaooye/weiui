"use client";
import { type HTMLAttributes, type ReactNode, useEffect, useMemo, useRef } from "react";
import { useFocusTrap } from "../../hooks/use-focus-trap";
import { LayerContext, useLayer } from "../../hooks/use-layer";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { domProps } from "../../utils/dom-props";
import { getFirstFocusable } from "../../utils/focus";
import { useDialogContext } from "./DialogContext";

export interface DialogContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function DialogContent({ children, ...props }: DialogContentProps) {
  const { controller } = useDialogContext();
  const isOpen = controller.isOpen();
  const contentRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useFocusTrap(contentRef, isOpen);
  // Of nested dialogs only the topmost answers a press outside.
  const { layer, isTop } = useLayer(isOpen);
  const gate = useMemo(
    () => ({
      interactOutside: (...args: Parameters<typeof controller.interactOutside>) => {
        if (isTop()) controller.interactOutside(...args);
      },
    }),
    [controller, isTop],
  );
  useOutsidePress(contentRef, gate, isOpen);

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

  useEffect(() => {
    if (isOpen) {
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div ref={contentRef} {...domProps(controller.getContentProps(), props)}>
      <LayerContext.Provider value={layer}>{children}</LayerContext.Provider>
    </div>
  );
}
