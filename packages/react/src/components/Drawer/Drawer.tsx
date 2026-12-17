"use client";

import type { DrawerController } from "@weiui/core";
import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { getFirstFocusable, type UseDisclosureProps, useFocusTrap } from "../../headless";
import { useDrawer, useSwipeDismiss } from "../../headless/components/Drawer/use-drawer";
import { useAccessibleNameRef, useDiagnosticRef } from "../../headless/hooks/use-diagnostics";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { askOnEscape } from "../../headless/utils/ask-on-escape";
import { checkOverlayName, requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { Portal } from "../Portal";

type DrawerSide = "left" | "right" | "top" | "bottom" | "start" | "end";

/**
 * A new object on every render of the drawer, so that every part under it renders again and reads
 * the controller afresh.
 */
interface DrawerContextValue {
  controller: DrawerController;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

function useDrawerContext(): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  return requireRoot(ctx, "Drawer");
}

export interface DrawerProps extends UseDisclosureProps {
  /** DrawerTrigger / DrawerContent / DrawerClose sub-components. */
  children: ReactNode;
  /** Edge the drawer slides in from; `start` and `end` follow the writing direction. @default "right" */
  side?: DrawerSide;
}

export function Drawer({ children, side = "right", ...disclosureProps }: DrawerProps) {
  const controller = useDrawer({ ...disclosureProps, side });
  return <DrawerContext.Provider value={{ controller }}>{children}</DrawerContext.Provider>;
}

export interface DrawerTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Trigger content (typically a `<Button>`). */
  children: ReactNode;
}

export const DrawerTrigger = forwardRef<HTMLButtonElement, DrawerTriggerProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useDrawerContext();
    const nameRef = useAccessibleNameRef("DrawerTrigger", false, ref);

    return (
      <button
        ref={nameRef}
        {...domProps(controller.getTriggerProps(), { type: "button" as const, ...props })}
      >
        {children}
      </button>
    );
  },
);
DrawerTrigger.displayName = "DrawerTrigger";

type SwipeHandlers = Pick<
  HTMLAttributes<HTMLElement>,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
>;

/**
 * Pointer-drag-to-dismiss hook. Tracks pointer from drag start, translates
 * the element toward the close edge (capped so the user cannot drag past
 * the open position), and fires `onDismiss` when the release exceeds
 * 50px translation OR 0.3+ px/ms velocity.
 *
 * Disabled automatically when `prefers-reduced-motion: reduce`.
 */
export function useSwipeToDismiss({
  side,
  onDismiss,
  enabled = true,
}: {
  side: DrawerSide;
  onDismiss: () => void;
  enabled?: boolean;
}) {
  // Core follows the drag and decides; DrawerContent itself gets the same from Core's drawer.
  const swipe = useSwipeDismiss({ side, onDismiss, enabled });
  const { listeners, style } = swipe.getSwipeProps();
  const handlers: SwipeHandlers = enabled ? domProps<SwipeHandlers>({ listeners }) : {};
  return { handlers, style, isDragging: swipe.getState().offset !== 0 };
}

export interface DrawerContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Drawer body content. */
  children: ReactNode;
  /** Called when a pointerdown fires outside the drawer content. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called when Escape is pressed. Call `event.preventDefault()` to keep the drawer open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

export function DrawerContent({
  children,
  className,
  onInteractOutside,
  onEscapeKeyDown,
  style,
  ...props
}: DrawerContentProps) {
  const { controller } = useDrawerContext();
  const isOpen = controller.isOpen();
  const contentRef = useRef<HTMLDivElement>(null);
  const checkedRef = useDiagnosticRef<HTMLDivElement>(
    (element) => checkOverlayName(element, "Drawer"),
    contentRef,
  );
  const previousFocusRef = useRef<HTMLElement | null>(null);
  // Whether the drawer is on the page: from opening until its exit animation has played out.
  const [mounted, setMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    // If the runtime has no active CSS animation (jsdom, reduced motion,
    // animations disabled), unmount immediately so consumers don't see
    // a stale dialog. Otherwise rely on onAnimationEnd, with a 300ms
    // fallback matching `--wui-motion-duration-base`.
    const el = contentRef.current;
    const animationName = el ? window.getComputedStyle(el).animationName : "";
    if (!animationName || animationName === "none") {
      setMounted(false);
      return;
    }
    const t = setTimeout(() => setMounted(false), 300);
    return () => clearTimeout(t);
  }, [isOpen, mounted]);

  useFocusTrap(contentRef, isOpen);
  useOutsidePress(contentRef, controller, isOpen, onInteractOutside);

  useEffect(() => {
    if (isOpen && mounted) {
      // Only capture the previous activeElement once when the drawer
      // first becomes open.
      if (!previousFocusRef.current) {
        previousFocusRef.current = document.activeElement as HTMLElement;
      }
      const firstFocusable = contentRef.current && getFirstFocusable(contentRef.current);
      if (firstFocusable) {
        firstFocusable.focus();
      } else if (contentRef.current) {
        contentRef.current.focus();
      }
    } else if (!isOpen && previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen, mounted]);

  useEffect(() => {
    if (isOpen) {
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [isOpen]);

  const handleAnimationEnd = () => {
    if (!isOpen) setMounted(false);
  };

  if (!mounted) return null;

  // Core's `data-state` drives the stylesheet's slide in and out; while dragged, Core's transform
  // wins over the consumer's style.
  return (
    <Portal>
      {isOpen && <div {...domProps(controller.getOverlayProps())} className="wui-drawer-overlay" />}
      <div
        ref={checkedRef}
        onAnimationEnd={handleAnimationEnd}
        {...domProps(
          controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }),
          {
            // Focusable itself, for when nothing inside is.
            tabIndex: -1,
            ...props,
            style,
          },
        )}
        className={cn("wui-drawer", `wui-drawer--${controller.getSide()}`, className)}
      >
        {children}
      </div>
    </Portal>
  );
}

export const DrawerHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("wui-drawer__header", className)} {...props} />
  ),
);
DrawerHeader.displayName = "DrawerHeader";

export const DrawerFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("wui-drawer__footer", className)} {...props} />
  ),
);
DrawerFooter.displayName = "DrawerFooter";

export interface DrawerCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button content (text or icon). */
  children: ReactNode;
}

export const DrawerClose = forwardRef<HTMLButtonElement, DrawerCloseProps>(
  ({ children, ...props }, ref) => {
    const { controller } = useDrawerContext();
    const nameRef = useAccessibleNameRef("DrawerClose", false, ref);
    // Its children name the button: Core's default name would hide a label like "Cancel".
    return (
      <button ref={nameRef} {...domProps(controller.getCloseProps({ label: null }), props)}>
        {children}
      </button>
    );
  },
);
DrawerClose.displayName = "DrawerClose";
