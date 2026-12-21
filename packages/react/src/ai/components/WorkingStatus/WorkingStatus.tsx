// Generated from packages/core/src/blueprint/components/ai/working-status.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 8fbaaccbc3d125e2
"use client";
import type { WorkingStatusController } from "@weiui/core/ai";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useWorkingStatus } from "../../../ai/headless/activity/WorkingStatus/use-working-status";
import { domProps } from "../../../headless/utils/dom-props";

/** What WorkingStatus gives its parts: a new object each render, so that each reads the controller afresh. */
const WorkingStatusContext = /* @__PURE__ */ createContext<{
  readonly controller: WorkingStatusController;
} | null>(null);

export interface WorkingStatusProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "active"
    | "children"
    | "label"
    | "minLabelInterval"
    | "remindEvery"
    | "showElapsed"
    | "startedAt"
  > {
  /** What it is doing. */
  label?: string;
  active?: boolean;
  /** When the work started, in epoch milliseconds: the elapsed count starts there. */
  startedAt?: number;
  /** Whether the elapsed seconds show. */
  showElapsed?: boolean;
  /** Milliseconds of silence after which "Still working" is said; `0`: never. */
  remindEvery?: number;
  /** The least time, in milliseconds, between two labels shown. */
  minLabelInterval?: number;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const WorkingStatus = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, WorkingStatusProps>(function WorkingStatus(
    {
      label,
      active = true,
      startedAt,
      showElapsed = false,
      remindEvery = 10000,
      minLabelInterval = 2000,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useWorkingStatus({
      label,
      active,
      startedAt,
      showElapsed,
      remindEvery,
      minLabelInterval,
    });
    return (
      <WorkingStatusContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getIndicatorProps())} />
          <span
            {...domProps<ComponentPropsWithoutRef<"span">>(controller.getStatusProps(), {
              "aria-label": attrAriaLabel,
              "aria-labelledby": attrAriaLabelledby,
              "aria-describedby": attrAriaDescribedby,
            })}
          >
            {controller.isActive() ? controller.getState().label : ""}
          </span>
          {!(controller.getElapsedText() === "") ? (
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getElapsedProps())}>
              {controller.getElapsedText()}
            </span>
          ) : null}
        </div>
      </WorkingStatusContext.Provider>
    );
  }),
  { displayName: "WorkingStatus" },
);
