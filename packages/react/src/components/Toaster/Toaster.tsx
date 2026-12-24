// Generated from packages/core/src/blueprint/components/toaster.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated afbd42bc972a060c
"use client";
import type { ToasterController, ToastPosition } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
} from "react";
import { useToaster } from "../../headless/components/Toaster/use-toaster";
import { domProps } from "../../headless/utils/dom-props";
import { ToastPortal } from "../../headless/utils/popup-portal";
import { cn } from "../../utils/cn";
import { Toast } from "../Toast/Toast";

/** What Toaster gives its parts: a new object each render, so that each reads the controller afresh. */
export const ToasterContext = /* @__PURE__ */ createContext<{
  readonly controller: ToasterController<string>;
} | null>(null);

export interface ToasterProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "position"> {
  position?: ToastPosition;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Toaster = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ToasterProps>(function Toaster(
    { position = "bottom-right", children, className, ...rest },
    ref,
  ) {
    const controller = useToaster({ position });
    return (
      <ToasterContext.Provider value={{ controller }}>
        <ToastPortal>
          <div
            ref={ref}
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getViewportProps(), rest)}
            className={cn(
              "wui-toaster",
              position !== undefined && `wui-toaster--${position}`,
              className,
            )}
          >
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getAnnouncerProps())}
              className="wui-sr-only"
            >
              {controller.getState().announcement}
            </div>
            {controller.getToasts().map((toast) => (
              <Fragment key={toast.id}>
                <Toast
                  title={toast.title}
                  description={toast.description}
                  variant={toast.variant}
                  duration={toast.duration}
                  actionLabel={toast.action?.label}
                  index={controller.getPlacement(toast.id)?.index}
                  total={controller.getPlacement(toast.id)?.total}
                  expanded={controller.getPlacement(toast.id)?.expanded}
                  onDismiss={controller.dismissalOf(toast.id)}
                  onAction={toast.action?.onClick}
                />
              </Fragment>
            ))}
          </div>
        </ToastPortal>
      </ToasterContext.Provider>
    );
  }),
  { displayName: "Toaster" },
);
