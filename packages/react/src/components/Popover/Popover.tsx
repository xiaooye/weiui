"use client";
import type { PopoverController } from "@weiui/core";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { type UseDisclosureProps, useFloatingMenu, useFocusTrap } from "../../headless";
import {
  usePopover,
  usePopoverFocus,
  useScrollOutside,
} from "../../headless/components/Popover/use-popover";
import { useAccessibleNameRef, useDiagnosticRef } from "../../headless/hooks/use-diagnostics";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { askOnEscape } from "../../headless/utils/ask-on-escape";
import { checkOverlayName, requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { Portal } from "../Portal";

type PopoverSide = "top" | "right" | "bottom" | "left";
type PopoverAlign = "start" | "center" | "end";

type FloatingPlacement =
  | "top"
  | "right"
  | "bottom"
  | "left"
  | "top-start"
  | "top-end"
  | "right-start"
  | "right-end"
  | "bottom-start"
  | "bottom-end"
  | "left-start"
  | "left-end";

function toPlacement(side: PopoverSide, align: PopoverAlign): FloatingPlacement {
  if (align === "center") return side;
  return `${side}-${align}` as FloatingPlacement;
}

/**
 * A new object on every render of the popover, so that every part under it renders again and
 * reads the controller afresh.
 */
interface PopoverContextValue {
  controller: PopoverController;
  refs: ReturnType<typeof useFloatingMenu>["refs"];
  floatingStyles: CSSProperties;
  arrowRef: MutableRefObject<HTMLElement | null>;
  arrowData: { x?: number; y?: number } | undefined;
  placement: string;
}

const PopoverContext = createContext<PopoverContextValue | null>(null);

function usePopoverContext(): PopoverContextValue {
  const ctx = useContext(PopoverContext);
  return requireRoot(ctx, "Popover");
}

export interface PopoverProps extends UseDisclosureProps {
  /** PopoverTrigger / PopoverContent / PopoverArrow sub-components. */
  children: ReactNode;
  /** Preferred side of the trigger to position the popover on. @default "bottom" */
  side?: PopoverSide;
  /** Alignment along the chosen side. @default "start" */
  align?: PopoverAlign;
  /** Distance in pixels between trigger and content. @default 8 */
  offset?: number;
  /** Viewport padding (px) used by collision detection when flipping/shifting. @default 8 */
  collisionPadding?: number;
  /** When true, traps focus inside the popover while open. @default false */
  modal?: boolean;
  /**
   * When true, popover stays open while ancestors scroll. Default: false
   * (popover closes on scroll to avoid stale anchor positions).
   * Opt in when the consumer keeps the anchor rect in sync with scroll
   * (e.g. via ResizeObserver on a live target).
   */
  stickyOnScroll?: boolean;
}

export function Popover({
  children,
  side = "bottom",
  align = "start",
  offset = 8,
  collisionPadding = 8,
  modal = false,
  stickyOnScroll = false,
  ...disclosureProps
}: PopoverProps) {
  const controller = usePopover({ ...disclosureProps, modal, stickyOnScroll });
  const arrowRef = useRef<HTMLElement | null>(null);

  const { refs, floatingStyles, middlewareData, placement } = useFloatingMenu({
    open: controller.isOpen(),
    placement: toPlacement(side, align),
    offsetPx: offset,
    collisionPadding,
    arrowRef,
  });

  return (
    <PopoverContext.Provider
      value={{
        controller,
        refs,
        floatingStyles,
        arrowRef,
        arrowData: middlewareData.arrow,
        placement,
      }}
    >
      {children}
    </PopoverContext.Provider>
  );
}
Popover.displayName = "Popover";

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Trigger content (typically a `<Button>`). */
  children: ReactNode;
  /** Render the single child element in place of this part's own `<button>`, with the part's props merged onto it. */
  asChild?: boolean;
}

export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  ({ children, asChild, ...props }, ref) => {
    const { controller, refs } = usePopoverContext();
    const setRef = useMemo(
      () => mergeRefs<HTMLButtonElement>(refs.setReference, ref),
      [refs.setReference, ref],
    );
    const nameRef = useAccessibleNameRef("PopoverTrigger", asChild, setRef);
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
PopoverTrigger.displayName = "PopoverTrigger";

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Popover body content. */
  children: ReactNode;
  /** Called when a pointerdown fires outside the popover. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called when Escape is pressed. Call `event.preventDefault()` to keep the popover open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Called after open before initial auto-focus. Call `event.preventDefault()` to skip focusing. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called before focus returns to the trigger on close. Call `event.preventDefault()` to skip restore. */
  onCloseAutoFocus?: (event: Event) => void;
}

export function PopoverContent({
  children,
  style,
  onInteractOutside,
  onEscapeKeyDown,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: PopoverContentProps) {
  const { controller, refs, floatingStyles } = usePopoverContext();
  const isOpen = controller.isOpen();
  const contentRef = useRef<HTMLDivElement>(null);
  const setRefs = useMemo(
    () => mergeRefs<HTMLDivElement>(contentRef, refs.setFloating),
    [refs.setFloating],
  );

  const checkedRef = useDiagnosticRef<HTMLDivElement>((element) => {
    if (element.getAttribute("role") === "dialog") checkOverlayName(element, "Popover");
  }, setRefs);

  useFocusTrap(contentRef, isOpen && controller.isModal());
  // Core decides what a press or a scroll outside does; only the page can tell what is outside.
  useOutsidePress(contentRef, controller, isOpen, onInteractOutside);
  // Floating UI's position goes stale once the anchor's scroll container moves.
  useScrollOutside(contentRef, controller, isOpen);
  usePopoverFocus(contentRef, isOpen, onOpenAutoFocus, onCloseAutoFocus);

  if (!isOpen) return null;

  return (
    <Portal>
      <div
        ref={checkedRef}
        {...domProps(
          controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }),
          { ...props, style: { ...floatingStyles, ...style } },
        )}
      >
        {children}
      </div>
    </Portal>
  );
}
PopoverContent.displayName = "PopoverContent";

export interface PopoverCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button content (text or icon). */
  children: ReactNode;
}

export const PopoverClose = forwardRef<HTMLButtonElement, PopoverCloseProps>(
  ({ children, ...props }, ref) => {
    const { controller } = usePopoverContext();
    const nameRef = useAccessibleNameRef("PopoverClose", false, ref);
    // Its children name the button: Core's default name would hide a label like "Done".
    return (
      <button ref={nameRef} {...domProps(controller.getCloseProps({ label: null }), props)}>
        {children}
      </button>
    );
  },
);
PopoverClose.displayName = "PopoverClose";

export interface PopoverArrowProps extends HTMLAttributes<HTMLSpanElement> {
  /** Arrow size in pixels. @default 8 */
  size?: number;
}

export function PopoverArrow({ size = 8, style, ...props }: PopoverArrowProps) {
  const { controller, arrowRef, arrowData, placement } = usePopoverContext();
  const side = placement.split("-")[0] as PopoverSide;
  const staticSide: PopoverSide = (
    { top: "bottom", right: "left", bottom: "top", left: "right" } as const
  )[side];

  return (
    <span
      ref={(el) => {
        arrowRef.current = el;
      }}
      {...domProps(controller.getArrowProps(), {
        className: "wui-popover__arrow",
        ...props,
        style: {
          position: "absolute",
          width: size,
          height: size,
          background: "inherit",
          left: arrowData?.x != null ? `${arrowData.x}px` : undefined,
          top: arrowData?.y != null ? `${arrowData.y}px` : undefined,
          [staticSide]: `-${size / 2}px`,
          transform: "rotate(45deg)",
          ...style,
        },
      })}
    />
  );
}
PopoverArrow.displayName = "PopoverArrow";
