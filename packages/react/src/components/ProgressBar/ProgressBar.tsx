// Generated from packages/core/src/blueprint/components/progress-bar.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated e1db86ce6160ad02
"use client";
import { progressBarStrings as progressBarDefaults, semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** How far along a task is, or that it is under way. */
export interface ProgressBarProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "color" | "indeterminate" | "label" | "max" | "showLabel" | "size" | "value"
  > {
  /** How far along it is. */
  value?: number;
  /** The value when it is done. */
  max?: number;
  /** Its height. */
  size?: "sm" | "md" | "lg";
  /** Its colour. */
  color?: "primary" | "success" | "destructive" | "warning";
  /** Under way, how far unknown. */
  indeterminate?: boolean;
  /** What a reader hears it named. Default: the strings table's. */
  label?: string;
  /** Shows the percent ("42%") over the bar. */
  showLabel?: boolean;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** How far along a task is, or that it is under way. */
export const ProgressBar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, ProgressBarProps>(function ProgressBar(
    {
      value = 0,
      max = 100,
      size = "md",
      color = "primary",
      indeterminate = false,
      label,
      showLabel = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const progressBarStrings = useGroupStrings("progressBar", progressBarDefaults);
    return (
      <div
        ref={ref}
        {...semanticPart("progress-bar", "root")}
        role="progressbar"
        {...rest}
        aria-valuenow={indeterminate ? undefined : value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label ?? progressBarStrings?.label}
        className={cn(
          "wui-progress",
          !(size === "md") && size !== undefined && `wui-progress--${size}`,
          !(color === "primary") && color !== undefined && `wui-progress--${color}`,
          indeterminate && "wui-progress--indeterminate",
          showLabel && !indeterminate && "wui-progress--with-label",
          className,
        )}
      >
        <div
          style={{
            ...((indeterminate
              ? undefined
              : Math.min(100, Math.max(0, (value / max) * 100)) === undefined
                ? undefined
                : `${Math.min(100, Math.max(0, (value / max) * 100))}%`) === undefined
              ? {}
              : {
                  inlineSize: indeterminate
                    ? undefined
                    : Math.min(100, Math.max(0, (value / max) * 100)) === undefined
                      ? undefined
                      : `${Math.min(100, Math.max(0, (value / max) * 100))}%`,
                }),
          }}
          className="wui-progress__bar"
        />
        {showLabel && !indeterminate ? (
          <span aria-hidden="true" className="wui-progress__label">
            {Math.round(Math.min(100, Math.max(0, (value / max) * 100))) === undefined
              ? undefined
              : `${Math.round(Math.min(100, Math.max(0, (value / max) * 100)))}%`}
          </span>
        ) : null}
      </div>
    );
  }),
  { displayName: "ProgressBar" },
);
