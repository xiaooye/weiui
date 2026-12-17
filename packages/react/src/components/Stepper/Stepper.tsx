"use client";
import type { StepperController } from "@weiui/core";
import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { useStepper } from "../../headless/components/Stepper/use-stepper";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

/**
 * A new object on every render of the stepper, so that every step under it renders again and reads
 * the controller afresh.
 */
interface StepperContextValue {
  controller: StepperController;
}

const StepperContext = createContext<StepperContextValue | null>(null);

function useStepperContext(): StepperContextValue {
  const ctx = useContext(StepperContext);
  return requireRoot(ctx, "Stepper");
}

export interface StepperProps extends HTMLAttributes<HTMLDivElement> {
  /** Zero-indexed active step. */
  activeStep: number;
  /** Stepper content — typically Step and StepSeparator components. */
  children: ReactNode;
  /** Layout orientation. @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** When provided, Step indicators and labels become clickable to jump between steps. */
  onActiveStepChange?: (index: number) => void;
}

// Auto-inject `index` into <Step> and <StepSeparator> children when the
// consumer hasn't set one explicitly. Index = position in the Step
// sequence (StepSeparators share the index of the preceding Step).
function injectIndices(children: ReactNode): ReactNode {
  let stepIdx = 0;
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const el = child as ReactElement<{ index?: number; __wuiStep?: boolean; __wuiSep?: boolean }>;
    const type = el.type as { __wuiStep?: boolean; __wuiSep?: boolean };
    if (type?.__wuiStep) {
      const currentIdx = el.props.index ?? stepIdx;
      stepIdx += 1;
      if (el.props.index === undefined) {
        return cloneElement(el, { index: currentIdx });
      }
      return el;
    }
    if (type?.__wuiSep) {
      // Separator sits between step N and N+1; use index N-1 (preceding step).
      const sepIdx = el.props.index ?? Math.max(0, stepIdx - 1);
      if (el.props.index === undefined) {
        return cloneElement(el, { index: sepIdx });
      }
      return el;
    }
    return el;
  });
}

export const Stepper = forwardRef<HTMLDivElement, StepperProps>(
  (
    { activeStep, orientation = "horizontal", onActiveStepChange, className, children, ...props },
    ref,
  ) => {
    const controller = useStepper({ id: props.id, activeStep, orientation, onActiveStepChange });
    return (
      <StepperContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps(controller.getRootProps(), props)}
          className={cn(
            "wui-stepper",
            orientation === "vertical" && "wui-stepper--vertical",
            className,
          )}
        >
          {injectIndices(children)}
        </div>
      </StepperContext.Provider>
    );
  },
);
Stepper.displayName = "Stepper";

export interface StepProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional explicit index. Omit to let Stepper auto-infer from child order. */
  index?: number;
  /** Step label shown next to the indicator. */
  label: ReactNode;
  /** Secondary text shown below the label. */
  description?: ReactNode;
  /** Error state — renders an error indicator and description color. */
  error?: boolean;
  /** Custom icon to replace the numeric indicator. */
  icon?: ReactNode;
  /** Custom icon for the completed state (defaults to a checkmark). */
  completedIcon?: ReactNode;
  /** Custom icon for the error state (defaults to "!"). */
  errorIcon?: ReactNode;
}

type StepComponent = ReturnType<typeof forwardRef<HTMLDivElement, StepProps>> & {
  __wuiStep?: boolean;
};

export const Step: StepComponent = forwardRef<HTMLDivElement, StepProps>(
  (
    {
      index = 0,
      label,
      description,
      error,
      icon,
      completedIcon,
      errorIcon,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const { controller } = useStepperContext();
    const { completed } = controller.getStepState(index, error);

    const renderIndicatorContent = () => {
      if (error) return errorIcon ?? "!";
      if (completed) return completedIcon ?? "✓";
      if (icon) return icon;
      return index + 1;
    };

    return (
      <div
        ref={ref}
        {...domProps(controller.getStepProps(index, error), props)}
        className={cn("wui-step", className)}
      >
        <div className="wui-step__indicator">{renderIndicatorContent()}</div>
        <div>
          <div className="wui-step__label">{label}</div>
          {description && <div className="wui-step__description">{description}</div>}
        </div>
        {children}
      </div>
    );
  },
);
Step.displayName = "Step";
Step.__wuiStep = true;

export interface StepSeparatorProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional explicit index. Omit to let Stepper auto-infer. */
  index?: number;
}

type StepSeparatorComponent = ReturnType<typeof forwardRef<HTMLDivElement, StepSeparatorProps>> & {
  __wuiSep?: boolean;
};

export const StepSeparator: StepSeparatorComponent = forwardRef<HTMLDivElement, StepSeparatorProps>(
  ({ index = 0, className, ...props }, ref) => {
    const { controller } = useStepperContext();
    return (
      <div
        ref={ref}
        {...domProps(controller.getSeparatorProps(index), props)}
        className={cn("wui-step__separator", className)}
      />
    );
  },
);
StepSeparator.displayName = "StepSeparator";
StepSeparator.__wuiSep = true;
