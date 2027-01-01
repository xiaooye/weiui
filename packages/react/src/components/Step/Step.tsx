// Generated from packages/core/src/blueprint/components/stepper.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 5444984fe8916e64
"use client";
import type { StepperController, StepperOrientation } from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { useStepper } from "../../headless/components/Stepper/use-stepper";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { createItemIndex } from "../../headless/utils/items";
import { Slot } from "../../headless/utils/slot";
import { cn } from "../../utils/cn";

/** What Step gives its parts: a new object each render, so that each reads the controller afresh. */
const StepContext = /* @__PURE__ */ createContext<{
  readonly controller: StepperController;
} | null>(null);

/** A Step's place among Stepper's Step parts. */
const StepPlaces = /* @__PURE__ */ createItemIndex("Stepper");

/** A StepSeparator's place among Stepper's StepSeparator parts. */
const StepSeparatorPlaces = /* @__PURE__ */ createItemIndex("Stepper");

export interface StepperProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "activeStep"
    | "asChild"
    | "children"
    | "defaultActiveStep"
    | "onActiveStepChange"
    | "orientation"
  > {
  /**
   * The owner's activeStep, while it holds one: shown as given, and changes are only reported. With
   * `onActiveStepChange`, the owner holds it.
   */
  activeStep?: number;
  /** The activeStep at first, while it holds its own state. */
  defaultActiveStep?: number;
  orientation?: StepperOrientation;
  /** Called with the step the user picks; the active one too, when it is picked again. */
  onActiveStepChange?: (index: number) => void;
  /** Step and StepSeparator parts representing progress through the sequence. */
  children?: ReactNode;
  /**
   * Render the single child element in place of this part's own element, with the part's props
   * merged onto it; what the part would render inside it is the child's own.
   */
  asChild?: boolean;
}

export const Stepper = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, StepperProps>(function Stepper(
    {
      activeStep,
      defaultActiveStep = 0,
      orientation = "horizontal",
      onActiveStepChange,
      asChild = false,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const controller = useStepper({
      id: rest.id,
      activeStep,
      defaultActiveStep,
      onActiveStepChange,
      orientation,
    });
    const content = children;
    const { nodes: numbered0 } = StepPlaces.number(content, [Step]);
    const { nodes: numbered } = StepSeparatorPlaces.number(numbered0, [StepSeparator]);
    const elementProps = {
      ...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest),
      className: cn(
        "wui-stepper",
        orientation === "vertical" && "wui-stepper--vertical",
        className,
      ),
    } as const;
    return (
      <StepContext.Provider value={{ controller }}>
        {asChild ? (
          <Slot ref={ref} {...elementProps}>
            {numbered}
          </Slot>
        ) : (
          <div ref={ref} {...elementProps}>
            {numbered}
          </div>
        )}
      </StepContext.Provider>
    );
  }),
  { displayName: "Stepper" },
);

/** One step: its indicator (its number, a check once completed), its label. */
export interface StepProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "completedIcon"
    | "description"
    | "error"
    | "errorIcon"
    | "icon"
    | "index"
    | "label"
  > {
  /** Its place (0-based); without one, its place among the stepper's steps. */
  index?: number;
  /** Its label; the `label` slot can stand in for it. */
  label?: string | ReactNode;
  /** Secondary text below the label; the `description` slot can stand in for it. */
  description?: string | ReactNode;
  /** In error: an error mark instead of its number. */
  error?: boolean;
  /** The content of its `errorIcon` slot. */
  errorIcon?: ReactNode;
  /** The content of its `completedIcon` slot. */
  completedIcon?: ReactNode;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** Label and supporting content of the step. */
  children?: ReactNode;
}

/** One step: its indicator (its number, a check once completed), its label. */
export const Step = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, StepProps>(function Step(
    {
      index,
      label,
      description,
      error = false,
      errorIcon,
      completedIcon,
      icon,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const root = requireRoot(useContext(StepContext), "Stepper", "Step");
    const controller = root.controller;
    const position = StepPlaces.useIndex("Step");
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getStepProps(index ?? position, error),
          rest,
        )}
        className={cn("wui-step", className)}
      >
        <div className="wui-step__indicator">
          {error
            ? (errorIcon ?? "!")
            : controller.getStepState(index ?? position, error)?.completed
              ? (completedIcon ?? "✓")
              : (icon ?? (index ?? position) + 1)}
        </div>
        <div>
          <div className="wui-step__label">{label ?? label}</div>
          {description || description != null ? (
            <div className="wui-step__description">{description ?? description}</div>
          ) : null}
        </div>
        {children}
      </div>
    );
  }),
  { displayName: "Step" },
);

/** The line from one step to the next: completed once the stepper is past it. */
export interface StepSeparatorProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "index"> {
  /** The step it follows (0-based); without one, its place among the stepper's separators. */
  index?: number;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The line from one step to the next: completed once the stepper is past it. */
export const StepSeparator = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, StepSeparatorProps>(function StepSeparator(
    { index, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(StepContext), "Stepper", "StepSeparator");
    const controller = root.controller;
    const position = StepSeparatorPlaces.useIndex("StepSeparator");
    return (
      <div
        ref={ref}
        {...domProps<ComponentPropsWithoutRef<"div">>(
          controller.getSeparatorProps(index ?? position),
          rest,
        )}
        className={cn("wui-step__separator", className)}
      />
    );
  }),
  { displayName: "StepSeparator" },
);
