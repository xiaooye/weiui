// Generated from packages/core/src/blueprint/components/toast.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 66a77291f3780029
"use client";
import { type ToastController, toastWords } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useToast } from "../../headless/components/Toast/use-toast";
import { usePartChecksRef } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";
import { ToasterContext } from "../Toaster/Toaster";

/** What Toast gives its parts: a new object each render, so that each reads the controller afresh. */
const ToastContext = /* @__PURE__ */ createContext<{ readonly controller: ToastController } | null>(
  null,
);

export interface ToastProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "actionLabel"
    | "children"
    | "description"
    | "duration"
    | "expanded"
    | "index"
    | "onAction"
    | "onDismiss"
    | "title"
    | "total"
    | "variant"
  > {
  /** How long it stays once shown, in milliseconds; 0 or less stays until dismissed. */
  duration?: number;
  /** How it looks; a destructive or a warning toast is urgent, an alert. */
  variant?: "default" | "success" | "destructive" | "warning" | "loading";
  /** Its title; the `title` slot can stand in for it. */
  title?: string | ReactNode;
  /** Its description; the `description` slot can stand in for it. */
  description?: string | ReactNode;
  /** The label of its action button, shown while given: `action` runs it. */
  actionLabel?: string;
  /** Its place in the stack, oldest first. */
  index?: number;
  /** How many toasts the stack holds. */
  total?: number;
  /** Whether the stack is spread out. */
  expanded?: boolean;
  /** The toast asks to go: its time ran out, it was swiped away, closed, or its action taken. */
  onDismiss?: () => void;
  /** Handles the action event. */
  onAction?: () => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Toast = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ToastProps>(function Toast(
    {
      duration = 0,
      variant = "default",
      title,
      description,
      actionLabel,
      index = 0,
      total = 1,
      expanded = false,
      onDismiss,
      onAction,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const toaster = useContext(ToasterContext);
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useToast({
      duration,
      onDismiss: () => onDismiss?.(),
      urgent: variant === "destructive" || variant === "warning",
    });
    const effect0 = !(variant === "destructive" || variant === "warning");
    const effect0Arg0 = toaster?.controller?.announce;
    useEffect(() => {
      if (!effect0) return undefined;
      const release: unknown = effect0Arg0?.(toastWords(elementRef.current));
      return typeof release === "function" ? (release as () => void) : undefined;
    }, [effect0, effect0Arg0]);
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const partRef = usePartChecksRef<HTMLDivElement>({ timing: "Toast" }, setRef);
    return (
      <ToastContext.Provider value={{ controller }}>
        <div
          ref={partRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(
            controller.getRootProps({ index: index, total: total, expanded: expanded }),
            rest,
          )}
          className={cn("wui-toast", variant !== undefined && `wui-toast--${variant}`, className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps())}
            className="wui-toast__content"
          >
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTitleProps())}
              className="wui-toast__title"
            >
              {title ?? title}
            </div>
            {description != null || description != null ? (
              <div
                {...domProps<ComponentPropsWithoutRef<"div">>(controller.getDescriptionProps())}
                className="wui-toast__description"
              >
                {description ?? description}
              </div>
            ) : null}
          </div>
          {actionLabel != null ? (
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getActionProps(() => onAction?.()),
              )}
              className="wui-toast__action"
            >
              {actionLabel}
            </button>
          ) : null}
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getCloseProps())}
            className="wui-toast__close"
          >
            {"×"}
          </button>
        </div>
      </ToastContext.Provider>
    );
  }),
  { displayName: "Toast" },
);
