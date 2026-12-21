import { createStepperController, type StepperController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseStepperOptions {
  /** The root's ID. Generated when absent. */
  id?: string;
  /** The step the user is on (0-based), when the owner holds it. */
  activeStep?: number;
  /** The step at first, when the stepper holds its own state. */
  defaultActiveStep?: number;
  orientation?: "horizontal" | "vertical";
  /** Called with the step the user picks. While it is given, the steps can be picked. */
  onActiveStepChange?: (index: number) => void;
}

/**
 * Core's stepper, bound to the calling component: the component renders again when the stepper
 * changes, and the controller always reads the options of the latest render.
 */
export function useStepper(options: UseStepperOptions): StepperController {
  const generatedId = useId("stepper");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createStepperController({
      id: options.id ?? generatedId,
      defaultActiveStep: options.defaultActiveStep,
      activeStep: () => latest.current.activeStep,
      orientation: () => latest.current.orientation ?? "horizontal",
      clickable: () => Boolean(latest.current.onActiveStepChange),
      onActiveStepChange: (index) => latest.current.onActiveStepChange?.(index),
    }),
  );
  return controller;
}
