"use client";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { useOverlayNameRef } from "../../hooks/use-diagnostics";
import { useFocusTrap } from "../../hooks/use-focus-trap";
import { OverlayContext, useOutsidePress } from "../../hooks/use-outside-press";
import { useUnanchoredLayer } from "../../hooks/use-overlay-layer";
import { useFocusMoves } from "../../hooks/use-page";
import { domProps } from "../../utils/dom-props";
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

  useFocusTrap(contentRef, isOpen);
  // Of overlays open at once only the topmost answers a press outside: Core's stack decides.
  const overlay = useOutsidePress(contentRef, controller, isOpen, undefined, "release");
  // Focus noted before `showModal()` moves it in (so called before the layer), moved to the first
  // focusable element as it opens, and given back as Core's `returnFocus` says for what closed it.
  useFocusMoves(isOpen, contentRef);
  useUnanchoredLayer(contentRef, isOpen, {
    modal: true,
    lockScroll: true,
    onDismiss: () => controller.close(),
  });

  if (!isOpen) return null;

  return (
    <dialog ref={checkedRef} {...domProps(controller.getContentProps(), props)}>
      <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>
    </dialog>
  );
}
