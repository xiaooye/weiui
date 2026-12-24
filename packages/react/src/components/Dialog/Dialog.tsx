// Generated from packages/core/src/blueprint/components/dialog.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated bcacc8b88cdef94a
"use client";
import type { DialogController } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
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
export type DialogSize = "sm" | "md" | "lg" | "full";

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
  },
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
    "asChild" | "children" | "inline" | "onEscapeKeyDown" | "onInteractOutside" | "size" | "to"
  > {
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
  /** @remarks Size of the dialog panel. */
  size?: DialogSize;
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
      onInteractOutside,
      onEscapeKeyDown,
      size: suppliedSize,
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
    const root = requireRoot(useContext(DialogContext), "Dialog", "DialogContent");
    const controller = root.controller;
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
    const setRef = useMemo(() => mergeRefs<HTMLDialogElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDialogElement>("Dialog", "DialogTitle", setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    if (!controller.isOpen()) return null;
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"dialog">>(
        controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }),
        { tabIndex: -1, ...rest },
      ),
      className: cn("wui-dialog__content", dialogContentVariants.size[size], className),
    } as const;
    return (
      <PopupPortal layer={{ native: native || portalTarget === null, container: portalTarget }}>
        {native || !controller.isModal() ? null : (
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
