"use client";
import { type ReactNode, useSyncExternalStore } from "react";
import { useToast, useToaster } from "../../headless/components/Toast/use-toast";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { getToasts, removeToast, subscribe, type ToastAction } from "./toast-store";

export type ToasterPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToasterProps {
  /** Viewport corner where toasts stack. @default "bottom-right" */
  position?: ToasterPosition;
}

export function Toaster({ position = "bottom-right" }: ToasterProps = {}) {
  const toasts = useSyncExternalStore(subscribe, getToasts, getToasts);
  const toaster = useToaster(position);
  const { expanded } = toaster.getState();

  return (
    <div
      {...domProps(toaster.getViewportProps())}
      className={cn("wui-toaster", `wui-toaster--${position}`)}
    >
      {toasts.map((t, index) => (
        <ToastItem key={t.id} toast={t} index={index} expanded={expanded} total={toasts.length} />
      ))}
    </div>
  );
}

function ToastItem({
  toast: t,
  index,
  expanded,
  total,
}: {
  toast: {
    id: string;
    title: ReactNode;
    description?: ReactNode;
    variant: string;
    duration: number;
    action?: ToastAction;
  };
  index: number;
  expanded: boolean;
  total: number;
}) {
  const controller = useToast({
    duration: t.duration,
    onDismiss: () => removeToast(t.id),
    // An error or a warning interrupts; any other toast is announced politely.
    urgent: t.variant === "destructive" || t.variant === "warning",
  });

  return (
    <div
      {...domProps(controller.getRootProps({ index, total, expanded }))}
      className={cn("wui-toast", `wui-toast--${t.variant}`)}
    >
      <div {...domProps(controller.getContentProps())} className="wui-toast__content">
        <div {...domProps(controller.getTitleProps())} className="wui-toast__title">
          {t.title}
        </div>
        {t.description && (
          <div {...domProps(controller.getDescriptionProps())} className="wui-toast__description">
            {t.description}
          </div>
        )}
      </div>
      {t.action && (
        <button
          {...domProps(controller.getActionProps(t.action.onClick))}
          className="wui-toast__action"
        >
          {t.action.label}
        </button>
      )}
      <button {...domProps(controller.getCloseProps())} className="wui-toast__close">
        ×
      </button>
    </div>
  );
}
