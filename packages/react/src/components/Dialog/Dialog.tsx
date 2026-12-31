// Generated from packages/core/src/blueprint/components/dialog.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 4831a576e8855456
"use client";
import { afterExit, type DialogController, keepShellDock, watchSheetDrag } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDialog } from "../../headless/components/Dialog/use-dialog";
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
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** The values of the prop typed by it. */
export type DialogSize = "sm" | "md" | "lg" | "full" | "screen";

/** What Dialog gives its parts: a new object each render, so that each reads the controller afresh. */
const DialogContext = /* @__PURE__ */ createContext<{
  readonly controller: DialogController;
} | null>(null);

/** The classes of DialogContent's variants, by prop and value. */
const dialogContentVariants = {
  size: {
    sm: "wui-dialog__content--sm",
    md: "wui-dialog__content--md",
    lg: "wui-dialog__content--lg",
    full: "wui-dialog__content--full",
    screen: "wui-dialog__content--screen",
  },
  placement: { center: "", top: "wui-dialog__content--top" },
} as const;

export interface DialogProps {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * Whether the dialog is modal: the content says so in `aria-modal`, and the runtime traps focus
   * in it.
   */
  modal?: boolean;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported. With
   * `onOpenChange`, the owner holds it.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Its content, or a function of what it gives its content. */
  children?:
    | ReactNode
    | ((scope: {
        open: ReturnType<DialogController["isOpen"]>;
        close: DialogController["close"];
      }) => ReactNode);
}

export const Dialog = /* @__PURE__ */ Object.assign(
  function Dialog({
    modal = true,
    open,
    defaultOpen = false,
    onOpenChange,
    children,
    ...rest
  }: DialogProps) {
    const controller = useDialog({ modal, id: rest.id, open, defaultOpen, onOpenChange });
    const content =
      typeof children === "function"
        ? children({ open: controller.isOpen(), close: controller.close })
        : children;
    return <DialogContext.Provider value={{ controller }}>{content}</DialogContext.Provider>;
  },
  { displayName: "Dialog" },
);

export interface DialogTriggerProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Visible label or control that opens the dialog. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DialogTrigger = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, DialogTriggerProps>(function DialogTrigger(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DialogContext), "Dialog", "DialogTrigger");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("DialogTrigger", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps(), {
        type: asChild ? undefined : "button",
        ...rest,
      }),
      className: cn("wui-dialog__trigger", className),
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
  { displayName: "DialogTrigger" },
);

export interface DialogContentProps
  extends Omit<
    ComponentPropsWithoutRef<"dialog">,
    | "asChild"
    | "children"
    | "inline"
    | "keepDock"
    | "onEscapeKeyDown"
    | "onInteractOutside"
    | "padding"
    | "placement"
    | "size"
    | "swipeable"
    | "to"
    | "tone"
  > {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** `dark` has what it holds in the dark theme, whatever the page's: a film. */
  tone?: "dark";
  /**
   * With `size="screen"`, leaves the AppShellDock of the page in reach, over it: a film, and the
   * player under it.
   */
  keepDock?: boolean;
  /**
   * With `size="screen"`, whether a finger that pulls it down closes it. Off for what is swiped up
   * and down itself.
   */
  swipeable?: boolean;
  /**
   * Called when a press lands outside the dialog content. Call `event.preventDefault()` to keep it
   * open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Called when Escape is pressed, or the browser asks for the dialog to close (Android's back).
   * Call `event.preventDefault()` to keep it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /**
   * @remarks Size of the dialog panel. `screen` is no panel: it covers the window, edge to edge,
   * and keeps what it holds clear of the safe areas. A ScrollArea in it has the height the rest
   * leaves, and a Stack that is last in it reaches the end of the window.
   */
  size?: DialogSize;
  /**
   * @remarks Where the panel stands: in the middle of the window, or at its `top`, where it grows
   * downwards as it comes to hold more (a search).
   */
  placement?: "center" | "top";
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for it.
   * In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** Contents of the dialog, including its title, description and close control. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DialogContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDialogElement, DialogContentProps>(function DialogContent(
    {
      padding,
      tone,
      keepDock = false,
      swipeable = true,
      onInteractOutside,
      onEscapeKeyDown,
      size: suppliedSize,
      placement: suppliedPlacement,
      to = "body",
      inline = false,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.DialogContent;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const placement =
      suppliedPlacement === undefined ? (configured?.placement ?? "center") : suppliedPlacement;
    const root = requireRoot(useContext(DialogContext), "Dialog", "DialogContent");
    const controller = root.controller;
    const [localOpened, setLocalOpened] = useState(controller.isOpen());
    const contentRef = useRef<HTMLDialogElement>(null);
    const portalTarget = usePortalTarget(to, inline);
    const shown = controller.isOpen() && portalTarget !== undefined;
    const overlay = useOutsidePress([contentRef], controller, shown, onInteractOutside, "release");
    useFocusMoves(shown, contentRef);
    const overlayRef = useRef<HTMLDivElement>(null);
    const { native } = useUnanchoredLayer(contentRef, shown, {
      modal: controller.isModal() && !keepDock,
      lockScroll: controller.isModal(),
      onDismiss: () => {
        if (allowsEscape(onEscapeKeyDown)) controller.close();
      },
      backdrop: overlayRef,
    });
    useFocusTrap(contentRef, shown && controller.isModal() && !keepDock);
    const effect0 = shown && keepDock;
    useLayoutEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = keepShellDock(contentRef.current);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0]);
    const effect1 = shown && size === "screen" && swipeable;
    const effect1Arg0 = controller.close;
    useEffect(() => {
      if (!effect1) return undefined;
      const release: unknown = watchSheetDrag(contentRef.current, effect1Arg0);
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect1, effect1Arg0]);
    const effect2 = Boolean(controller.isOpen());
    const effect2Was = useRef(effect2);
    useEffect(() => {
      const was = effect2Was.current;
      effect2Was.current = effect2;
      if (!effect2 || was) return;
      setLocalOpened(true);
    }, [effect2]);
    const effect3 = localOpened && !controller.isOpen();
    useEffect(() => {
      if (!effect3) return undefined;
      const release: unknown = afterExit(contentRef.current, () => setLocalOpened(false));
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect3]);
    const setRef = useMemo(() => mergeRefs<HTMLDialogElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDialogElement>("Dialog", "DialogTitle", setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!(controller.isOpen() || localOpened)) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"dialog">>(
        controller.getContentProps({
          modal: controller.isModal() && !keepDock,
          onEscapeKeyDown: askOnEscape(onEscapeKeyDown),
        }),
        { tabIndex: -1, ...rest },
      ),
      className: cn(
        "wui-dialog__content",
        tone === "dark" && "dark",
        padding === "none" && "wui-p-0",
        dialogContentVariants.size[size],
        dialogContentVariants.placement[placement],
        className,
      ),
    } as const;
    return (
      <PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>
        {native || !(controller.isModal() && !keepDock) ? null : (
          <div
            ref={overlayRef}
            {...domProps(controller.getOverlayProps())}
            className="wui-dialog__overlay"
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
  { displayName: "DialogContent" },
);

/**
 * The layer that dims the page behind a modal dialog. The content renders one itself where the
 * browser has no top layer (where it has one, `::backdrop` dims the page).
 */
export interface DialogOverlayProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * The layer that dims the page behind a modal dialog. The content renders one itself where the
 * browser has no top layer (where it has one, `::backdrop` dims the page).
 */
export const DialogOverlay = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, DialogOverlayProps>(function DialogOverlay(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DialogContext), "Dialog", "DialogOverlay");
    const controller = root.controller;
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getOverlayProps(), rest)}
        className={cn("wui-dialog__overlay", className)}
      />
    );
  }),
  { displayName: "DialogOverlay" },
);

export interface DialogTitleProps
  extends Omit<ComponentPropsWithoutRef<"h2">, "asChild" | "children"> {
  /** Visible title that provides the dialog's accessible name. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DialogTitle = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHeadingElement, DialogTitleProps>(function DialogTitle(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DialogContext), "Dialog", "DialogTitle");
    const controller = root.controller;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"h2">>(controller.getTitleProps(), rest),
      className: cn("wui-dialog__title", className),
    } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <h2 ref={ref} {...elementProps}>
        {children}
      </h2>
    );
  }),
  { displayName: "DialogTitle" },
);

export interface DialogDescriptionProps
  extends Omit<ComponentPropsWithoutRef<"p">, "asChild" | "children"> {
  /** Supporting text associated with the dialog as its description. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DialogDescription = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, DialogDescriptionProps>(
    function DialogDescription({ asChild = false, children, className, ...rest }, ref) {
      const root = requireRoot(useContext(DialogContext), "Dialog", "DialogDescription");
      const controller = root.controller;
      const elementProps = {
        ...domProps<ComponentPropsWithoutRef<"p">>(controller.getDescriptionProps(), rest),
        className: cn("wui-dialog__description", className),
      } as const;
      return asChild ? (
        <Slot ref={ref} {...elementProps}>
          {children}
        </Slot>
      ) : (
        <p ref={ref} {...elementProps}>
          {children}
        </p>
      );
    },
  ),
  { displayName: "DialogDescription" },
);

export interface DialogCloseProps
  extends Omit<ComponentPropsWithoutRef<"button">, "asChild" | "children"> {
  /** Custom close-button content; defaults to the standard close icon. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const DialogClose = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, DialogCloseProps>(function DialogClose(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DialogContext), "Dialog", "DialogClose");
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("DialogClose", asChild, ref);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"button">>(
        controller.getCloseProps({ label: children != null ? null : undefined }),
        rest,
      ),
      className: cn("wui-dialog__close", className),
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
  { displayName: "DialogClose" },
);
