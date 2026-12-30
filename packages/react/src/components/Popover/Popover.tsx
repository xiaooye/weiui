// Generated from packages/core/src/blueprint/components/popover.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 332d14073b74643f
"use client";
import { afterExit, type PopoverController } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePopover } from "../../headless/components/Popover/use-popover";
import { useAccessibleNameRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useFocusTrap } from "../../headless/hooks/use-focus-trap";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { useFocusMoves, useScrollOutside } from "../../headless/hooks/use-page";
import { allowsEscape, askOnEscape } from "../../headless/utils/ask-on-escape";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Popover gives its parts: a new object each render, so that each reads the controller afresh. */
const PopoverContext = /* @__PURE__ */ createContext<{
  readonly controller: PopoverController;
  readonly side: "top" | "bottom" | "start" | "end" | "left" | "right";
  readonly align: "start" | "center" | "end";
  readonly offset: number;
  readonly collisionPadding: number;
} | null>(null);

export interface PopoverProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** Whether the popover is modal: the runtime traps focus in its content while it is open. */
  modal?: boolean;
  /**
   * Whether the popover stays open while something it is not in scrolls. Off by default: such a
   * scroll moves the trigger, so the content would float in a stale place, and closes it instead.
   * For an owner that keeps the anchor in sync itself.
   */
  stickyOnScroll?: boolean;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** The side of its trigger it opens on; `start` and `end` follow the writing direction. */
  side?: "top" | "bottom" | "start" | "end" | "left" | "right";
  /** Where it lines up along that side. */
  align?: "start" | "center" | "end";
  /** The gap between the trigger and it, in pixels. */
  offset?: number;
  /** How close to the viewport's edges it may come where it is placed by measuring, in pixels. */
  collisionPadding?: number;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: {
        open: ReturnType<PopoverController["isOpen"]>;
        close: PopoverController["close"];
      }) => ReactNode);
}

export const Popover = /* @__PURE__ */ Object.assign(
  function Popover({
    modal = false,
    stickyOnScroll = false,
    open,
    defaultOpen = false,
    side = "bottom",
    align = "start",
    offset = 8,
    collisionPadding = 8,
    onOpenChange,
    children,
    ...rest
  }: PopoverProps) {
    const controller = usePopover({
      modal,
      stickyOnScroll,
      id: rest.id,
      open,
      defaultOpen,
      onOpenChange,
    });
    const content =
      typeof children === "function"
        ? children({ open: controller.isOpen(), close: controller.close })
        : children;
    return (
      <PopoverContext.Provider
        value={{
          controller,
          side: side,
          align: align,
          offset: offset,
          collisionPadding: collisionPadding,
        }}
      >
        {content}
      </PopoverContext.Provider>
    );
  },
  { displayName: "Popover" },
);

export interface PopoverTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Visible label or control that opens the popover. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const PopoverTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PopoverTriggerProps>(function PopoverTrigger(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(PopoverContext), "Popover", "PopoverTrigger");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("PopoverTrigger", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), {
        type: asChild ? undefined : "button",
        ...rest,
      }),
      className: cn("wui-popover__trigger", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {children}
      </button>
    );
  }),
  { displayName: "PopoverTrigger" },
);

/** The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`. */
export interface PopoverContentProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "asChild"
    | "children"
    | "onCloseAutoFocus"
    | "onEscapeKeyDown"
    | "onInteractOutside"
    | "onOpenAutoFocus"
  > {
  /** Called when a press lands outside the content. Call `event.preventDefault()` to keep it open. */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Called when Escape is pressed, or the browser asks for it to close (Android's back). Call
   * `event.preventDefault()` to keep it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /**
   * Called as focus moves into the content on open. Call `event.preventDefault()` to keep focus
   * where it is.
   */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called as focus returns on close. Call `event.preventDefault()` to leave focus alone. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Content displayed inside the popover. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`. */
export const PopoverContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent(
    {
      onInteractOutside,
      onEscapeKeyDown,
      onOpenAutoFocus,
      onCloseAutoFocus,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(PopoverContext), "Popover", "PopoverContent");
    const controller = root.controller;
    const [localOpened, setLocalOpened] = useState(controller.isOpen());
    const contentRef = useRef<HTMLDivElement>(null);
    const overlay = useOutsidePress(
      [contentRef],
      controller,
      controller.isOpen(),
      onInteractOutside,
      "release",
    );
    useScrollOutside(contentRef, () => controller.scrollOutside(), controller.isOpen());
    useFocusMoves(controller.isOpen(), contentRef, {
      askEnter: onOpenAutoFocus,
      askBack: onCloseAutoFocus,
    });
    useOverlayLayer(contentRef, controller.isOpen(), {
      anchored: true,
      measure: true,
      side: root.side,
      align: root.align,
      offset: root.offset,
      padding: root.collisionPadding,
      onDismiss: () => {
        if (allowsEscape(onEscapeKeyDown)) controller.close();
      },
    });
    useFocusTrap(contentRef, controller.isOpen() && controller.isModal());
    const effect0 = Boolean(controller.isOpen());
    const effect0Was = useRef(effect0);
    useEffect(() => {
      const was = effect0Was.current;
      effect0Was.current = effect0;
      if (!effect0 || was) return;
      setLocalOpened(true);
    }, [effect0]);
    const effect1 = localOpened && !controller.isOpen();
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = afterExit(contentRef.current, () => setLocalOpened(false));
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect1]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("Popover", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!(controller.isOpen() || localOpened)) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(
        controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }),
        rest,
      ),
      className: cn("wui-popover__content", className),
    } as const;
    return asChild ? (
      <Slot ref={overlayNameRef} {...elementProps}>
        {content}
      </Slot>
    ) : (
      <div ref={overlayNameRef} {...elementProps}>
        {content}
      </div>
    );
  }),
  { displayName: "PopoverContent" },
);

export interface PopoverCloseProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Custom close-button content; defaults to the standard close icon. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const PopoverClose = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PopoverCloseProps>(function PopoverClose(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(PopoverContext), "Popover", "PopoverClose");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("PopoverClose", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        controller.getCloseProps({ label: children != null ? null : undefined }),
        rest,
      ),
      className: cn("wui-popover__close", className),
    } as const;
    return asChild ? (
      <Slot ref={nameRef} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <button ref={nameRef} {...elementProps}>
        {children ?? (
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        )}
      </button>
    );
  }),
  { displayName: "PopoverClose" },
);

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export interface PopoverArrowProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children" | "size"> {
  /** Its size, in pixels. */
  size?: number;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** An arrow on the edge that faces the trigger, pointing at its middle. */
export const PopoverArrow = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLSpanElement, PopoverArrowProps>(function PopoverArrow(
    { size = 8, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(PopoverContext), "Popover", "PopoverArrow");
    const controller = root.controller;
    return (
      <span
        ref={ref}
        {...domProps<
          ComponentPropsWithoutRef<"span"> & Record<`data-${string}`, string | number | undefined>
        >(controller.getArrowProps(), { ...rest, "data-arrow-size": size })}
        className={cn("wui-popover__arrow", className)}
      />
    );
  }),
  { displayName: "PopoverArrow" },
);
