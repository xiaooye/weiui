"use client";
import { focusOrigin } from "@weiui/core";
import { type HTMLAttributes, type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { useOverlayNameRef } from "../../hooks/use-diagnostics";
import { useFocusTrap } from "../../hooks/use-focus-trap";
import { OverlayContext, useOutsidePress } from "../../hooks/use-outside-press";
import { useUnanchoredLayer } from "../../hooks/use-overlay-layer";
import { domProps } from "../../utils/dom-props";
import { getFirstFocusable } from "../../utils/focus";
import { useDialogContext } from "./DialogContext";

export interface DialogContentProps extends HTMLAttributes<HTMLDialogElement> {
  children: ReactNode;
}

/**
 * The dialog, a `<dialog>`: shown with `showModal()` in the top layer where the browser has it,
 * the page behind inert; otherwise rendered where it is written, with focus kept inside.
 */
export function DialogContent({ children, ...props }: DialogContentProps) {
  const { controller } = useDialogContext();
  const isOpen = controller.isOpen();
  const contentRef = useRef<HTMLDialogElement>(null);
  const checkedRef = useOverlayNameRef<HTMLDialogElement>("Dialog", "DialogTitle", contentRef);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useFocusTrap(contentRef, isOpen);
  // Of overlays open at once only the topmost answers a press outside: Core's stack decides.
  const overlay = useOutsidePress(contentRef, controller, isOpen);

  // Where focus was, before the dialog opens and `showModal()` moves it in.
  useLayoutEffect(() => {
    if (isOpen) previousFocusRef.current = focusOrigin(contentRef.current);
  }, [isOpen]);
  useUnanchoredLayer(contentRef, isOpen, {
    modal: true,
    lockScroll: true,
    onDismiss: () => controller.close(),
  });

  useEffect(() => {
    if (isOpen) {
      const firstFocusable = contentRef.current && getFirstFocusable(contentRef.current);
      if (firstFocusable) firstFocusable.focus();
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog ref={checkedRef} {...domProps(controller.getContentProps(), props)}>
      <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>
    </dialog>
  );
}
