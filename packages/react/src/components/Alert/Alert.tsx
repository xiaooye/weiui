// Generated from packages/core/src/blueprint/components/alert.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated c2ef71cab72bcd19
"use client";
import type { AlertController, AlertVariant } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useAlert } from "../../headless/components/Alert/use-alert";
import { domProps } from "../../headless/utils/dom-props";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Alert gives its parts: a new object each render, so that each reads the controller afresh. */
const AlertContext = /* @__PURE__ */ createContext<{ readonly controller: AlertController } | null>(
  null,
);

export interface AlertProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "action" | "children" | "color" | "dismissible" | "icon" | "onDismiss"
  > {
  /**
   * How severe the message is: its intent, as `color` names it on every component. Shown as the
   * root's `data-variant`.
   */
  color?: AlertVariant;
  /** Whether it has a dismiss button. */
  dismissible?: boolean;
  /** Called when the reader closes the alert, before it is hidden. */
  onDismiss?: () => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** The content of its `action` slot. */
  action?: ReactNode;
  /** Message and supporting content of the alert. */
  children?: ReactNode;
}

export const Alert = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, AlertProps>(function Alert(
    { color = "info", dismissible = false, onDismiss, icon, action, children, className, ...rest },
    ref,
  ) {
    const controller = useAlert({ color, onDismiss: () => onDismiss?.() });
    if (controller.isDismissed()) return null;
    return (
      <AlertContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-alert", color !== undefined && `wui-alert--${color}`, className)}
        >
          {!(icon === null) ? (
            <span
              {...domProps<ComponentPropsWithoutRef<"span">>(controller.getIconProps())}
              className="wui-alert__icon"
            >
              {icon ??
                (color === "success"
                  ? "✓"
                  : color === "warning"
                    ? "⚠"
                    : color === "destructive"
                      ? "✕"
                      : "ℹ")}
            </span>
          ) : null}
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getBodyProps())}
            className="wui-alert__body"
          >
            {children}
          </div>
          {action != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getActionProps())}
              className="wui-alert__action"
            >
              {action}
            </div>
          ) : null}
          {dismissible ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getCloseProps())}
              className="wui-alert__close"
            >
              {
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
              }
            </button>
          ) : null}
        </div>
      </AlertContext.Provider>
    );
  }),
  { displayName: "Alert" },
);

/** Its title. */
export interface AlertTitleProps
  extends Omit<ComponentPropsWithoutRef<"h5">, "asChild" | "children"> {
  /** Its title. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** Its title. */
export const AlertTitle = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLHeadingElement, AlertTitleProps>(function AlertTitle(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-alert__title", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <h5 ref={ref} {...elementProps}>
        {children}
      </h5>
    );
  }),
  { displayName: "AlertTitle" },
);

/** What it says. */
export interface AlertDescriptionProps
  extends Omit<ComponentPropsWithoutRef<"p">, "asChild" | "children"> {
  /** What it says. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

/** What it says. */
export const AlertDescription = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLParagraphElement, AlertDescriptionProps>(function AlertDescription(
    { asChild = false, children, className, ...rest },
    ref,
  ) {
    const elementProps = { ...rest, className: cn("wui-alert__description", className) } as const;
    return asChild ? (
      <Slot ref={ref} {...elementProps}>
        {children}
      </Slot>
    ) : (
      <p ref={ref} {...elementProps}>
        {children}
      </p>
    );
  }),
  { displayName: "AlertDescription" },
);
