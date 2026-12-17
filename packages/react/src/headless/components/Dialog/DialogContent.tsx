"use client";
import {
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useDiagnosticRef } from "../../hooks/use-diagnostics";
import { useFocusTrap } from "../../hooks/use-focus-trap";
import { LayerContext, useLayer } from "../../hooks/use-layer";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { useOverlayLayer } from "../../hooks/use-overlay-layer";
import { checkOverlayName } from "../../utils/diagnostics";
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
  const checkedRef = useDiagnosticRef<HTMLDialogElement>(
    (element) => checkOverlayName(element, "Dialog", "DialogTitle"),
    contentRef,
  );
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

  // Where focus was, before the dialog opens and `showModal()` moves it in.
  useLayoutEffect(() => {
    if (isOpen) previousFocusRef.current = document.activeElement as HTMLElement | null;
  }, [isOpen]);
  useOverlayLayer(contentRef, isOpen, {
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
      <LayerContext.Provider value={layer}>{children}</LayerContext.Provider>
    </dialog>
  );
}
