// Generated from packages/core/src/blueprint/components/sparkline.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 6ff26ea52fbefcc2
"use client";
import type { SparklineController } from "@weiui/core";
import { type ComponentPropsWithoutRef, createContext, forwardRef, type ReactNode } from "react";
import { useSparkline } from "../../headless/components/Sparkline/use-sparkline";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/** What Sparkline gives its parts: a new object each render, so that each reads the controller afresh. */
const SparklineContext = /* @__PURE__ */ createContext<{
  readonly controller: SparklineController;
} | null>(null);

/**
 * One series over time as a small line, as wide as its room. Name it with `label`: a screen
 * reader hears its first, last and lowest value.
 */
export interface SparklineProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "color"
    | "filled"
    | "formatValue"
    | "height"
    | "interactive"
    | "label"
    | "labels"
    | "onTargetChange"
    | "shape"
    | "target"
    | "targetStep"
    | "values"
  > {
  /** The values, in even steps, the oldest first. */
  values: readonly number[];
  /** What each value is of: a day, a month. Read with it. */
  labels?: readonly string[];
  shape?: "line" | "step";
  /** Whether a press or the arrow keys read its points. */
  interactive?: boolean;
  /** A value that is waited for: a dashed line. */
  target?: number;
  /** What a moved target is a whole number of. */
  targetStep?: number;
  /** What it shows, for a screen reader. */
  label?: string;
  /** A value as text. */
  formatValue?: (value: number) => string;
  /** How tall it is, in pixels. */
  height?: number;
  /** Its colour: how what it shows is. */
  color?: "default" | "primary" | "success" | "warning" | "destructive";
  /** A faint ground under its line. */
  filled?: boolean;
  /** Called with the target once it is moved, by a finger, a mouse or the keys: it can be then. */
  onTargetChange?: (target: number) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/**
 * One series over time as a small line, as wide as its room. Name it with `label`: a screen
 * reader hears its first, last and lowest value.
 */
export const Sparkline = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SparklineProps>(function Sparkline(
    {
      values,
      labels,
      shape = "line",
      interactive = false,
      target,
      targetStep = 1,
      label,
      formatValue,
      height = 48,
      color = "default",
      filled = false,
      onTargetChange,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const controller = useSparkline({
      values,
      labels,
      shape,
      interactive,
      target,
      onTargetChange:
        onTargetChange !== undefined ? (target: number) => onTargetChange?.(target) : undefined,
      targetStep,
      label,
      formatValue,
    });
    return (
      <SparklineContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), {
            ...rest,
            style: {
              ...style,
              ...(height === undefined ? {} : { "--wui-sparkline-height": height }),
            },
          })}
          className={cn(
            "wui-sparkline",
            !(color === "default") && color !== undefined && `wui-sparkline--${color}`,
            filled && "wui-sparkline--filled",
            className,
          )}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPlotProps())}
            className="wui-sparkline__plot"
          >
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getMarkProps())}
              className="wui-sparkline__mark"
            />
          </div>
          {controller.getState().point != null ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getReadoutProps())}
              className="wui-sparkline__readout"
            >
              <span>{controller.getReadout()}</span>
            </div>
          ) : null}
          {controller.hasTarget() ? (
            <div
              {...domProps<ComponentPropsWithoutRef<"div">>(controller.getTargetProps())}
              className="wui-sparkline__target"
            >
              <span className="wui-sparkline__target-label">{controller.getTargetText()}</span>
            </div>
          ) : null}
        </div>
      </SparklineContext.Provider>
    );
  }),
  { displayName: "Sparkline" },
);
