import { semanticPart, type WeiDOMProps } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, keyIs } from "./shared";

export type StepperOrientation = "horizontal" | "vertical";

export interface StepperState {
  /** The step the user is on, while the controller holds it (0-based). */
  activeStep: number;
}

/** Where one step stands. */
export interface StepperStepState {
  active: boolean;
  /** A step before the active one, unless it is in error. */
  completed: boolean;
}

export interface StepperOptions {
  id: string;
  /** @default 0 */
  defaultActiveStep?: number;
  /**
   * The owner's step, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: picking a step only reports it,
   * through `onStepSelect`. `getState()` stays the controller's own state.
   */
  activeStep?: () => number | undefined;
  /** Give an accessor when the owner can change it. @default "horizontal" */
  orientation?: StepperOrientation | (() => StepperOrientation);
  /** Whether a step can be picked, by click or by Enter / Space on it. @default false */
  clickable?: boolean | (() => boolean);
  /** Called with the step the user picks; the active one too, when it is picked again. */
  onStepSelect?: (index: number) => void;
}

export interface StepperController extends Controller<StepperState> {
  /** The step the user is on: the owner's, when it holds it. */
  getActiveStep(): number;
  /** Pick step `index`: move to it, unless the owner holds the step, and report it. */
  selectStep(index: number): void;
  getStepState(index: number, error?: boolean): StepperStepState;
  getRootProps(): WeiDOMProps;
  getStepProps(index: number, error?: boolean): WeiDOMProps;
  /** The line after step `index`, toward the next one. */
  getSeparatorProps(index: number): WeiDOMProps;
}

export function createStepperController(options: StepperOptions): StepperController {
  const ids = createIds("stepper", options.id);
  const orientation = (): StepperOrientation =>
    typeof options.orientation === "function"
      ? options.orientation()
      : (options.orientation ?? "horizontal");
  const clickable = (): boolean =>
    typeof options.clickable === "function" ? options.clickable() : (options.clickable ?? false);
  const store = createStore<StepperState>({ activeStep: options.defaultActiveStep ?? 0 });
  const getActiveStep = () => options.activeStep?.() ?? store.getState().activeStep;
  const selectStep = (index: number) => {
    if (options.activeStep?.() === undefined) store.setState({ activeStep: index });
    options.onStepSelect?.(index);
  };
  const getStepState = (index: number, error = false): StepperStepState => ({
    active: index === getActiveStep(),
    completed: !error && index < getActiveStep(),
  });
  return {
    ...baseController(store),
    getActiveStep,
    selectStep,
    getStepState,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("stepper", "root", { orientation: orientation() }),
        id: ids.root,
      },
    }),
    getStepProps: (index, error = false) => {
      const step = getStepState(index, error);
      const pickable = clickable();
      return {
        attributes: {
          ...semanticPart("stepper", "step"),
          "data-active": step.active ? "" : undefined,
          "data-completed": step.completed ? "" : undefined,
          "data-error": error ? "" : undefined,
          "data-clickable": pickable ? "" : undefined,
          "aria-current": step.active ? "step" : undefined,
          role: pickable ? "button" : undefined,
          tabindex: pickable ? 0 : undefined,
        },
        listeners: {
          // A click anywhere in the step picks it: on its label as much as on its number.
          click: () => {
            if (pickable) selectStep(index);
          },
          // A key only when the step itself has focus: one inside it is for that control.
          keydown: (event) => {
            if (!pickable || event.target !== event.currentTarget) return;
            if (!keyIs(event, "Enter", " ")) return;
            event.preventDefault?.();
            selectStep(index);
          },
        },
      };
    },
    getSeparatorProps: (index) => ({
      attributes: {
        ...semanticPart("stepper", "separator"),
        "data-completed": index < getActiveStep() ? "" : undefined,
        "aria-hidden": true,
      },
    }),
  };
}
