// Generated from packages/core/src/blueprint/components/drawer.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 8ed323144b5bf0fc
"use client";
import {
  afterExit,
  type DrawerAnchor,
  type DrawerController,
  type DrawerDragFrom,
  type DrawerPlace,
  type DrawerSide,
  type DrawerSnap,
  drawerStrings as drawerDefaults,
  type RoomSize,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDrawer } from "../../headless/components/Drawer/use-drawer";
import { useAccessibleNameRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useFocusTrap } from "../../headless/hooks/use-focus-trap";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { useFocusMoves, useFollowingBeforePaint } from "../../headless/hooks/use-page";
import { allowsEscape, askOnEscape } from "../../headless/utils/ask-on-escape";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { PopupPortal, usePortalTarget } from "../../headless/utils/popup-portal";
import { Slot } from "../../headless/utils/slot";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Drawer gives its parts: a new object each render, so that each reads the controller afresh. */
const DrawerContext = /* @__PURE__ */ createContext<{
  readonly controller: DrawerController;
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly wide: DrawerPlace | undefined;
} | null>(null);

/** The classes of DrawerContent's variants, by prop and value. */
const drawerContentVariants = {
  size: { xs: "wui-drawer--xs", sm: "wui-drawer--sm", md: "", lg: "wui-drawer--lg" },
} as const;

export interface DrawerProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  side?: DrawerSide;
  /**
   * Where it stands instead while the window is wide: `"end"`, a sheet along the side, or
   * `"center"`, a dialog. It is the same drawer: what it holds, its focus and where it is scrolled
   * to stay as the window is made wider or narrower.
   */
  wide?: DrawerPlace;
  /** What it stands by with `wide="anchor"`, whatever opened it. */
  anchor?: DrawerAnchor | null;
  /** The side of it a drawer that stands by something is on. */
  anchorSide?: "top" | "bottom" | "start" | "end";
  /** Where it lines up along that side. */
  anchorAlign?: "start" | "center" | "end";
  /**
   * Whether Escape, and the phone's own way back, take a drawer that has a way back (`onBack`) one
   * step back rather than close it.
   */
  backOnDismiss?: boolean;
  /**
   * Whether something in it would be lost, what was typed: a press outside, a swipe, its handle,
   * Escape and the phone's way back then leave it open and tell `onDismissBlocked`. Its close
   * button and its owner close it as ever.
   */
  dirty?: boolean | (() => boolean);
  /** From which width of the window on it is wide. */
  wideFrom?: RoomSize;
  /**
   * The heights a bottom drawer stops at, each a share of the page's (`0.65`), or `"full"`: up to a
   * strip at the top of the page. It opens at the first.
   */
  snapPoints?: readonly DrawerSnap[];
  /**
   * The owner's snap, while it holds one: shown as given, and changes are only reported. With
   * `onSnapChange`, the owner holds it.
   */
  snap?: DrawerSnap;
  /**
   * What a finger pulls it by: `"handle"`, a bottom drawer's handle and the bar of its title alone;
   * `"anywhere"`, whatever in it does not scroll that way as well.
   */
  dragFrom?: DrawerDragFrom;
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
  /**
   * Called with the one of `snapPoints` a finger or its handle takes it to, and with the first as
   * it closes from another: it opens there again.
   */
  onSnapChange?: (snap: DrawerSnap) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** It was asked to close and stayed open, being `dirty`: the moment to ask the reader. */
  onDismissBlocked?: () => void;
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
    wide,
    anchor,
    anchorSide = "bottom",
    anchorAlign = "end",
    backOnDismiss = true,
    dirty = false,
    wideFrom,
    snapPoints,
    snap,
    dragFrom = "anywhere",
    open,
    defaultOpen = false,
    modal = true,
    onSnapChange,
    onOpenChange,
    onDismissBlocked,
    children,
    ...rest
  }: DrawerProps) {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const controller = useDrawer({
      side,
      wide,
      anchor,
      anchorSide,
      anchorAlign,
      backOnDismiss,
      dirty,
      onDismissBlocked: () => onDismissBlocked?.(),
      wideFrom,
      snapPoints,
      snap,
      onSnapChange,
      dragFrom,
      id: rest.id,
      open,
      defaultOpen,
      onOpenChange,
      modal,
    });
    const content =
      typeof children === "function"
        ? children({ open: controller.isOpen(), close: controller.close })
        : children;
    return (
      <DrawerContext.Provider value={{ controller, trigger: triggerRef, wide: wide }}>
        {content}
      </DrawerContext.Provider>
    );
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
    const triggerRef = root.trigger;
    const setRef = useMemo(() => mergeRefs<HTMLButtonElement>(ref, triggerRef), [ref, triggerRef]);
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("DrawerTrigger", asChild, setRef);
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

/**
 * The drawer itself: name it with its `title`, or with `aria-label` or `aria-labelledby`. Its
 * `back` event is that of the button at the start of its bar, which is there where someone
 * listens: for a drawer that shows a next step in place of what it held.
 */
export interface DrawerContentProps
  extends Omit<
    ComponentPropsWithoutRef<"dialog">,
    | "asChild"
    | "children"
    | "discard"
    | "inline"
    | "onBack"
    | "onEscapeKeyDown"
    | "onInteractOutside"
    | "size"
    | "step"
    | "title"
    | "titleLines"
    | "to"
  > {
  /** What it is about: it names the drawer, and shows in a bar at its top. */
  title?: string;
  /** The most lines its `title` takes, the rest cut with an ellipsis. Default: 1. */
  titleLines?: number;
  /**
   * Takes what it holds off the page once it has closed, so that nothing in it goes on. Default: it
   * stays, with its state, for the next time.
   */
  discard?: boolean;
  /**
   * Which step of several it shows, any text: as it changes, a step seen before is scrolled to
   * where it was and a new one to its top, and the focus stays in the drawer. Take one back with
   * its `back` event.
   */
  step?: string;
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
   * @remarks How wide it is where it does not cover the window: 13.5, 20, 24 and 32rem at a side or
   * by its trigger, 20, 24, 32 and 48rem in the middle.
   */
  size?: "xs" | "sm" | "md" | "lg";
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for it.
   * In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** Handles the back event. */
  onBack?: () => void;
  /**
   * Drawer body, including headings, actions and the close control. A bottom drawer is as tall as
   * what it holds, or as its `snapPoints` say, once it holds a DrawerHandle or a DrawerBody.
   */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * The drawer itself: name it with its `title`, or with `aria-label` or `aria-labelledby`. Its
 * `back` event is that of the button at the start of its bar, which is there where someone
 * listens: for a drawer that shows a next step in place of what it held.
 */
export const DrawerContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDialogElement, DrawerContentProps>(function DrawerContent(
    {
      title,
      titleLines,
      discard = false,
      step,
      onInteractOutside,
      onEscapeKeyDown,
      size: suppliedSize,
      to = "body",
      inline = false,
      onBack,
      asChild = false,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.DrawerContent;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const root = requireRoot(useContext(DrawerContext), "Drawer", "DrawerContent");
    const controller = root.controller;
    const drawerStrings = useGroupStrings("drawer", drawerDefaults);
    const [localOpened, setLocalOpened] = useState(controller.isOpen());
    const contentRef = useRef<HTMLDialogElement>(null);
    const triggerRef = root.trigger;
    const portalTarget = usePortalTarget(to, inline);
    const shown = controller.isOpen() && portalTarget !== undefined;
    const overlay = useOutsidePress(
      [contentRef, triggerRef],
      controller,
      shown,
      onInteractOutside,
      "release",
    );
    useFocusMoves(shown, contentRef);
    const overlayRef = useRef<HTMLDivElement>(null);
    const { native } = useOverlayLayer(contentRef, shown, {
      anchor: controller.isAnchored() ? () => controller.getAnchor(triggerRef.current) : undefined,
      measure: true,
      side: controller.getAnchorSide(),
      align: controller.getAnchorAlign(),
      offset: 8,
      modal: controller.isModal(),
      lockScroll: controller.isModal(),
      onDismiss: () => {
        if (allowsEscape(onEscapeKeyDown)) controller.dismiss();
      },
      backdrop: overlayRef,
    });
    useFocusTrap(contentRef, shown && controller.isModal());
    const effect0 = root.wide != null;
    useLayoutEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = controller.watchWide();
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect0]);
    const effect1 = shown;
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = controller.holdSteps(contentRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect1]);
    const effect2 = step;
    const effect2Arg0 = step;
    useFollowingBeforePaint(effect2, () => controller.showStep(contentRef.current, effect2Arg0));
    const effect3 = Boolean(controller.isOpen());
    const effect3Was = useRef(effect3);
    useEffect(() => {
      const was = effect3Was.current;
      effect3Was.current = effect3;
      if (!effect3 || was) return;
      setLocalOpened(true);
    }, [effect3]);
    const effect4 = discard && localOpened && !controller.isOpen();
    useEffect(() => {
      if (!effect4) return undefined;
      const release: unknown = afterExit(contentRef.current, () => setLocalOpened(false));
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect4]);
    const effect5 = shown && controller.getSide() === "bottom";
    useEffect(() => {
      if (!effect5) return undefined;
      const release: unknown = controller.holdSheet(contentRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [controller, effect5]);
    const setRef = useMemo(() => mergeRefs<HTMLDialogElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDialogElement>("Drawer", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!(controller.isOpen() || localOpened)) return null;
    const transitionStyle = controller.getState().dragOffset === 0 ? undefined : "none";
    const wuiDrawerSnapStyle = controller.getShares()?.now;
    const wuiDrawerLowStyle = controller.getShares()?.lowest;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"dialog">>(
        controller.getContentProps({
          titled: title != null,
          onBack: onBack !== undefined ? () => onBack?.() : undefined,
          onEscapeKeyDown: askOnEscape(onEscapeKeyDown),
        }),
        {
          tabIndex: -1,
          ...rest,
          style: {
            ...style,
            ...(transitionStyle === undefined ? {} : { transition: transitionStyle }),
            ...(wuiDrawerSnapStyle === undefined
              ? {}
              : { "--wui-drawer-snap": wuiDrawerSnapStyle }),
            ...(wuiDrawerLowStyle === undefined ? {} : { "--wui-drawer-low": wuiDrawerLowStyle }),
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
        controller.getSide() === "center" && "wui-drawer--center",
        controller.getSide() === "anchor" && "wui-drawer--anchor",
        drawerContentVariants.size[size],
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
            {title != null || onBack !== undefined ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBarProps())}
                className="wui-drawer__bar"
              >
                {onBack !== undefined ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(
                      controller.getBackProps(() => onBack?.()),
                      { "aria-label": drawerStrings.back },
                    )}
                    className="wui-drawer__back"
                  >
                    {
                      <svg
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                        aria-hidden="true"
                        focusable="false"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m15 18-6-6 6-6" />
                      </svg>
                    }
                  </button>
                ) : null}
                {title != null ? (
                  <h2
                    {...domProps<ComponentPropsWithoutRef<"h2">>(controller.getTitleProps(), {
                      style: {
                        ...(titleLines === undefined ? {} : { "--wui-lines": titleLines }),
                      } as CSSProperties,
                    })}
                    className={cn(
                      "wui-drawer__title",
                      titleLines != null && "wui-drawer__title--lines",
                    )}
                  >
                    {title}
                  </h2>
                ) : null}
              </div>
            ) : null}
            {content}
          </dialog>
        )}
      </PopupPortal>
    );
  }),
  { displayName: "DrawerContent" },
);

/**
 * The grip at the top of a bottom drawer, wherever in it it is written: a finger pulls the drawer
 * by it, and a press takes it to its next height, or closes one that has a single height.
 */
export interface DrawerHandleProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The grip at the top of a bottom drawer, wherever in it it is written: a finger pulls the drawer
 * by it, and a press takes it to its next height, or closes one that has a single height.
 */
export const DrawerHandle = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, DrawerHandleProps>(function DrawerHandle(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DrawerContext), "Drawer", "DrawerHandle");
    const controller = root.controller;
    const drawerStrings = useGroupStrings("drawer", drawerDefaults);
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("DrawerHandle", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getHandleProps(), {
          ...rest,
          "aria-label": controller.canExpand() ? drawerStrings.expand : drawerStrings.collapse,
        })}
        className={cn("wui-drawer__handle", className)}
      />
    );
  }),
  { displayName: "DrawerHandle" },
);

/**
 * The part of a bottom drawer that scrolls: only from its top does a finger pull the drawer down.
 */
export interface DrawerBodyProps
  extends Omit<ComponentPropsWithoutRef<"div">, "asChild" | "children"> {
  /** What a bottom drawer holds between its bar and its footer. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/**
 * The part of a bottom drawer that scrolls: only from its top does a finger pull the drawer down.
 */
export const DrawerBody = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, DrawerBodyProps>(function DrawerBody(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DrawerContext), "Drawer", "DrawerBody");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getBodyProps(), rest),
      className: cn("wui-drawer__body", className),
    } as const;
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
  { displayName: "DrawerBody" },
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
      className: cn("wui-drawer__close", className),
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
