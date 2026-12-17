"use client";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { useAlert } from "../../headless/components/Alert/use-alert";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export type AlertVariant = "info" | "success" | "warning" | "destructive";

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  /** The intent: how severe the message is. @default "info" */
  color?: AlertVariant;
  /** Alert body content. */
  children: ReactNode;
  /** Icon override. Defaults to a glyph for the color. Pass `null` to hide. */
  icon?: ReactNode | null;
  /** When true, renders a close button that hides the alert on click. */
  dismissible?: boolean;
  /** Called when the dismiss button is clicked. */
  onDismiss?: () => void;
  /** Content rendered on the trailing edge — typically action buttons. */
  action?: ReactNode;
}

const DEFAULT_ICONS: Record<AlertVariant, string> = {
  info: "\u2139", // ℹ
  success: "\u2713", // ✓
  warning: "\u26A0", // ⚠
  destructive: "\u2715", // ✕
};

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  (
    { color = "info", children, icon, dismissible, onDismiss, action, className, ...props },
    ref,
  ) => {
    const alert = useAlert({ color, onDismiss });
    if (alert.isDismissed()) return null;

    const resolvedIcon = icon === undefined ? DEFAULT_ICONS[color] : icon;

    return (
      <div
        ref={ref}
        {...domProps(alert.getRootProps(), {
          className: cn("wui-alert", `wui-alert--${color}`, className),
          ...props,
        })}
      >
        {resolvedIcon != null && resolvedIcon !== false && (
          <span {...domProps(alert.getIconProps(), { className: "wui-alert__icon" })}>
            {resolvedIcon}
          </span>
        )}
        <div {...domProps(alert.getBodyProps(), { className: "wui-alert__body" })}>{children}</div>
        {action && (
          <div {...domProps(alert.getActionProps(), { className: "wui-alert__action" })}>
            {action}
          </div>
        )}
        {dismissible && (
          <button {...domProps(alert.getCloseProps(), { className: "wui-alert__close" })}>
            {"\u2715"}
          </button>
        )}
      </div>
    );
  },
);
Alert.displayName = "Alert";

export const AlertTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h5 ref={ref} className={cn("wui-alert__title", className)} {...props} />
  ),
);
AlertTitle.displayName = "AlertTitle";

export const AlertDescription = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("wui-alert__description", className)} {...props} />
));
AlertDescription.displayName = "AlertDescription";
