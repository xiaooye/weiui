// Generated from packages/core/src/blueprint/components/ai/usage-meter.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b1e785149daec681
"use client";
import type { UsageMeterController, UsageThresholds } from "@weiui/core/ai";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useUsageMeter } from "../../../ai/headless/activity/UsageMeter/use-usage-meter";
import { domProps } from "../../../headless/utils/dom-props";

/** What UsageMeter gives its parts: a new object each render, so that each reads the controller afresh. */
const UsageMeterContext = /* @__PURE__ */ createContext<{
  readonly controller: UsageMeterController;
} | null>(null);

export interface UsageMeterProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "compact" | "label" | "max" | "thresholds" | "used" | "valueText"
  > {
  used: number;
  max: number;
  label?: string;
  thresholds?: UsageThresholds;
  /** What assistive technology reads for the value. */
  valueText?: string;
  /** Whether the visible value is short ("12K / 200K"). */
  compact?: boolean;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const UsageMeter = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, UsageMeterProps>(function UsageMeter(
    { used, max, label, thresholds, valueText, compact = true, children, className, ...rest },
    ref,
  ) {
    const controller = useUsageMeter({
      id: rest.id,
      used,
      max,
      label,
      thresholds,
      valueText,
      compact,
    });
    return (
      <UsageMeterContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLabelProps())}>
            {controller.getLabel()}
          </span>
          <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTrackProps())}>
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getBarProps())} />
          </span>
          <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getValueProps())}>
            {controller.getValueText()}
          </span>
          {!controller.getLevelProps()?.attributes?.hidden ? (
            <span {...domProps<ComponentPropsWithoutRef<"span">>(controller.getLevelProps())}>
              {controller.getLevelText()}
            </span>
          ) : null}
        </div>
      </UsageMeterContext.Provider>
    );
  }),
  { displayName: "UsageMeter" },
);
