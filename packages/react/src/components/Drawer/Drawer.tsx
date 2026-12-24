// Generated from packages/core/src/blueprint/components/drawer.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated dceb777ad251541b
"use client";
import type { DrawerController, DrawerSide } from "@weiui/core";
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
import { useDrawer } from "../../headless/components/Drawer/use-drawer";
import { useAccessibleNameRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useFocusTrap } from "../../headless/hooks/use-focus-trap";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useUnanchoredLayer } from "../../headless/hooks/use-overlay-layer";
import { useFocusMoves } from "../../headless/hooks/use-page";
import { allowsEscape, askOnEscape } from "../../headless/utils/ask-on-escape";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { PopupPortal, usePortalTarget } from "../../headless/utils/popup-portal";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Drawer gives its parts: a new object each render, so that each reads the controller afresh. */
const DrawerContext = /* @__PURE__ */ createContext<{
  readonly controller: DrawerController;
} | null>(null);

export interface DrawerProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  side?: DrawerSide;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it.
   */
  modal?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: {
        open: ReturnType<DrawerController["isOpen"]>;
        close: DrawerController["close"];
      }) => ReactNode);
}

export const Drawer = /* @__PURE__ */ Object.assign(
  function Drawer({
    side = "right",
    open,
    defaultOpen = false,
    modal = true,
    onOpenChange,
    children,
    ...rest
  }: DrawerProps) {
    const controller = useDrawer({ side, id: rest.id, open, defaultOpen, onOpenChange, modal });
    const content =
      typeof children === "function"
        ? children({ open: controller.isOpen(), close: controller.close })
        : children;
    return <DrawerContext.Provider value={{ controller }}>{content}</DrawerContext.Provider>;
  },
  { displayName: "Drawer" },
);

export interface DrawerTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Visible label or control that opens the drawer. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DrawerTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, DrawerTriggerProps>(function DrawerTrigger(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DrawerContext), "Drawer", "DrawerTrigger");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("DrawerTrigger", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), {
        type: asChild ? undefined : "button",
        ...rest,
      }),
      className,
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
  { displayName: "DrawerTrigger" },
);

/** The drawer itself: name it with `aria-label` or `aria-labelledby`. */
export interface DrawerContentProps
  extends Omit<
    ComponentPropsWithoutRef<"dialog">,
    "asChild" | "children" | "inline" | "onEscapeKeyDown" | "onInteractOutside" | "to"
  > {
  /**
   * Called when a press lands outside the drawer content. Call `event.preventDefault()` to keep it
   * open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Called when Escape is pressed, or the browser asks for the drawer to close (Android's back).
   * Call `event.preventDefault()` to keep it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for it.
   * In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** Drawer body, including headings, actions and the close control. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** The drawer itself: name it with `aria-label` or `aria-labelledby`. */
export const DrawerContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDialogElement, DrawerContentProps>(function DrawerContent(
    {
      onInteractOutside,
      onEscapeKeyDown,
      to = "body",
      inline = false,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(DrawerContext), "Drawer", "DrawerContent");
    const controller = root.controller;
    const [localOpened, setLocalOpened] = useState(controller.isOpen());
    const contentRef = useRef<HTMLDialogElement>(null);
    const portalTarget = usePortalTarget(to, inline);
    const shown = controller.isOpen() && portalTarget !== undefined;
    const overlay = useOutsidePress([contentRef], controller, shown, onInteractOutside, "release");
    useFocusMoves(shown, contentRef);
    const overlayRef = useRef<HTMLDivElement>(null);
    const { native } = useUnanchoredLayer(contentRef, shown, {
      modal: controller.isModal(),
      lockScroll: controller.isModal(),
      onDismiss: () => {
        if (allowsEscape(onEscapeKeyDown)) controller.close();
      },
      backdrop: overlayRef,
    });
    useFocusTrap(contentRef, shown && controller.isModal());
    const effect0 = Boolean(controller.isOpen());
    const effect0Was = useRef(effect0);
    useEffect(() => {
      const was = effect0Was.current;
      effect0Was.current = effect0;
      if (!effect0 || was) return;
      setLocalOpened(true);
    }, [effect0]);
    const setRef = useMemo(() => mergeRefs<HTMLDialogElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDialogElement>("Drawer", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!(controller.isOpen() || localOpened)) return null;
    const transitionStyle = controller.getState().dragOffset === 0 ? undefined : "none";
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"dialog">>(
        controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }),
        {
          tabIndex: -1,
          ...rest,
          style: {
            ...style,
            ...(transitionStyle === undefined ? {} : { transition: transitionStyle }),
          },
        },
      ),
      className: cn(
        "wui-drawer",
        controller.getSide() === "left" && "wui-drawer--left",
        controller.getSide() === "right" && "wui-drawer--right",
        controller.getSide() === "top" && "wui-drawer--top",
        controller.getSide() === "bottom" && "wui-drawer--bottom",
        controller.getSide() === "start" && "wui-drawer--start",
        controller.getSide() === "end" && "wui-drawer--end",
        className,
      ),
    } as const;
    return (
      <PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>
        {native || !controller.isModal() ? null : (
          <div
            ref={overlayRef}
            {...domProps(controller.getOverlayProps())}
            className="wui-drawer-overlay"
          />
        )}
        {asChild ? (
          <Slot ref={overlayNameRef} {...elementProps}>
            {content}
          </Slot>
        ) : (
          <dialog ref={overlayNameRef} {...elementProps}>
            {content}
          </dialog>
        )}
      </PopupPortal>
    );
  }),
  { displayName: "DrawerContent" },
);

export interface DrawerHeaderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DrawerHeader = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, DrawerHeaderProps>(function DrawerHeader(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-drawer__header", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "DrawerHeader" },
);

export interface DrawerFooterProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DrawerFooter = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, DrawerFooterProps>(function DrawerFooter(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-drawer__footer", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <div ref={ref} {...elementProps}>
        {children}
      </div>
    );
  }),
  { displayName: "DrawerFooter" },
);

export interface DrawerCloseProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Custom close-button content; defaults to the standard close icon. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DrawerClose = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, DrawerCloseProps>(function DrawerClose(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DrawerContext), "Drawer", "DrawerClose");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("DrawerClose", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        controller.getCloseProps({ label: children != null ? null : undefined }),
        rest,
      ),
      className,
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
  { displayName: "DrawerClose" },
);
