"use client";
import type { WeiDOMProps } from "@weiui/core";
import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { getFirstFocusable, type UseDisclosureProps, useFocusTrap } from "../../headless";
import { DialogContext, useDialogContext } from "../../headless/components/Dialog/DialogContext";
import { useDialog } from "../../headless/components/Dialog/use-dialog";
import { useAccessibleNameRef, useDiagnosticRef } from "../../headless/hooks/use-diagnostics";
import { LayerContext, useLayer } from "../../headless/hooks/use-layer";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { askOnEscape } from "../../headless/utils/ask-on-escape";
import { checkOverlayName } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";
import { Portal } from "../Portal";

/**
 * How deep the dialog being rendered is nested in others: on the fallback path it stacks above
 * each of them by z-index. In the top layer the order of opening stacks them.
 */
const DialogStackContext = createContext<number>(0);

export interface DialogProps extends UseDisclosureProps {
  /** DialogTrigger / DialogContent / DialogOverlay sub-components. */
  children: ReactNode;
  /** When true, renders a modal overlay and traps focus inside the dialog. @default true */
  modal?: boolean;
}

export function Dialog({ children, modal = true, ...disclosureProps }: DialogProps) {
  const controller = useDialog({ ...disclosureProps, modal });
  const depth = useContext(DialogStackContext) + 1;

  return (
    <DialogStackContext.Provider value={depth}>
      <DialogContext.Provider value={{ controller }}>{children}</DialogContext.Provider>
    </DialogStackContext.Provider>
  );
}

export interface DialogTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Trigger content (typically a `<Button>`). */
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export const DialogTrigger = forwardRef<HTMLButtonElement, DialogTriggerProps>(
  ({ children, asChild, ...props }, ref) => {
    const { controller } = useDialogContext();
    const nameRef = useAccessibleNameRef("DialogTrigger", asChild, ref);
    const dom = domProps(controller.getTriggerProps(), { type: "button" as const, ...props });

    return asChild ? (
      <Slot ref={nameRef} {...dom}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...dom}>
        {children}
      </button>
    );
  },
);
DialogTrigger.displayName = "DialogTrigger";

export interface DialogOverlayProps extends HTMLAttributes<HTMLDivElement> {}

/** An overlay rendered outside any dialog only dims the page: there is nothing in it to read. */
const DETACHED_OVERLAY: WeiDOMProps = { attributes: { "aria-hidden": true } };

export const DialogOverlay = forwardRef<HTMLDivElement, DialogOverlayProps>(
  ({ className, style, ...props }, ref) => {
    const ctx = useContext(DialogContext);
    const stackDepth = useContext(DialogStackContext);
    const depth = ctx ? stackDepth : 1;
    return (
      <div
        ref={ref}
        {...domProps(ctx?.controller.getOverlayProps() ?? DETACHED_OVERLAY, {
          ...props,
          style: { zIndex: 50 + depth * 10, ...style },
        })}
        className={cn("wui-dialog__overlay", className)}
      />
    );
  },
);
DialogOverlay.displayName = "DialogOverlay";

export type DialogSize = "sm" | "md" | "lg" | "full";

export interface DialogContentProps extends HTMLAttributes<HTMLDialogElement> {
  /** Dialog body — typically includes `DialogTitle`, `DialogDescription`, and `DialogClose`. */
  children: ReactNode;
  /** Width preset for the dialog panel. @default "md" */
  size?: DialogSize;
  /** Called when a pointerdown fires outside the dialog content. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called when Escape is pressed. Call `event.preventDefault()` to keep the dialog open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

export function DialogContent({
  children,
  className,
  size = "md",
  onInteractOutside,
  onEscapeKeyDown,
  style,
  ...props
}: DialogContentProps) {
  const { controller } = useDialogContext();
  const depth = useContext(DialogStackContext);
  const isOpen = controller.isOpen();
  const modal = controller.isModal();
  const contentRef = useRef<HTMLDialogElement>(null);
  const checkedRef = useDiagnosticRef<HTMLDialogElement>(
    (element) => checkOverlayName(element, "Dialog", "DialogTitle"),
    contentRef,
  );
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useFocusTrap(contentRef, isOpen && modal);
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
  useOutsidePress(contentRef, gate, isOpen, onInteractOutside);

  // Where focus was, before the dialog opens and `showModal()` moves it in.
  useLayoutEffect(() => {
    if (isOpen) previousFocusRef.current = document.activeElement as HTMLElement | null;
  }, [isOpen]);
  // In the top layer where the browser has it (then `::backdrop` dims the page, and the page
  // behind is inert); otherwise through a portal, over an overlay. The page does not scroll.
  const { native } = useOverlayLayer(contentRef, isOpen, {
    modal,
    lockScroll: modal,
    onDismiss: () => controller.close(),
  });

  useEffect(() => {
    if (isOpen) {
      const firstFocusable = contentRef.current && getFirstFocusable(contentRef.current);
      if (firstFocusable) {
        firstFocusable.focus();
      } else if (contentRef.current) {
        // Fallback: focus the dialog itself so Escape/keydown reaches it
        contentRef.current.focus();
      }
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const content = (
    <dialog
      ref={checkedRef}
      {...domProps(controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), {
        // Focusable itself, for when nothing inside is.
        tabIndex: -1,
        ...props,
        // Stacked by z-index only on the fallback path: the top layer stacks by opening.
        style: native ? style : { zIndex: 51 + depth * 10, ...style },
      })}
      className={cn("wui-dialog__content", `wui-dialog__content--${size}`, className)}
    >
      <LayerContext.Provider value={layer}>{children}</LayerContext.Provider>
    </dialog>
  );
  if (native) return content;
  return (
    <Portal>
      {modal && <DialogOverlay />}
      {content}
    </Portal>
  );
}

export interface DialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Title text. Rendered in an `<h2>` wired to the dialog's `aria-labelledby`. */
  children: ReactNode;
}

export function DialogTitle({ children, ...props }: DialogTitleProps) {
  const { controller } = useDialogContext();
  return <h2 {...domProps(controller.getTitleProps(), props)}>{children}</h2>;
}

export interface DialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  /** Description text. Rendered in a `<p>` wired to the dialog's `aria-describedby`. */
  children: ReactNode;
}

export function DialogDescription({ children, ...props }: DialogDescriptionProps) {
  const { controller } = useDialogContext();
  return <p {...domProps(controller.getDescriptionProps(), props)}>{children}</p>;
}

export interface DialogCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button content (text or icon). */
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export const DialogClose = forwardRef<HTMLButtonElement, DialogCloseProps>(
  ({ children, asChild, ...props }, ref) => {
    const { controller } = useDialogContext();
    const nameRef = useAccessibleNameRef("DialogClose", asChild, ref);
    // Its children name the button: Core's default name would hide a label like "Cancel".
    const dom = domProps(controller.getCloseProps({ label: null }), props);
    return asChild ? (
      <Slot ref={nameRef} {...dom}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...dom}>
        {children}
      </button>
    );
  },
);
DialogClose.displayName = "DialogClose";
