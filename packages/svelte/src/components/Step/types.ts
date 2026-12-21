// Generated from packages/core/src/blueprint/components/stepper.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 04a423fd566c4341
import type { StepperOrientation } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface StepperProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "activeStep"
    | "defaultActiveStep"
    | "orientation"
    | "onActiveStepChange"
    | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's activeStep, while it holds one: shown as given, and changes are only reported.
   * `bind:activeStep`.
   */
  activeStep?: number;
  /** The activeStep at first, while it holds its own state. */
  defaultActiveStep?: number;
  orientation?: StepperOrientation;
  /** Called with the activeStep an interaction asks for. */
  onActiveStepChange?: (activeStep: number) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** One step: its indicator (its number, a check once completed), its label. */
export interface StepProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "index"
    | "label"
    | "description"
    | "error"
    | "errorIcon"
    | "completedIcon"
    | "icon"
  > {
  /** Its place (0-based); without one, its place among the stepper's steps. */
  index?: number;
  /** Its label; the `label` slot can stand in for it. A snippet can stand in for the text. */
  label?: string | Snippet;
  /**
   * Secondary text below the label; the `description` slot can stand in for it. A snippet can
   * stand in for the text.
   */
  description?: string | Snippet;
  /** In error: an error mark instead of its number. */
  error?: boolean;
  /** The content of its errorIcon slot. */
  errorIcon?: Snippet;
  /** The content of its completedIcon slot. */
  completedIcon?: Snippet;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
}

/** The line from one step to the next: completed once the stepper is past it. */
export interface StepSeparatorProps extends Omit<SvelteHTMLElements["div"], "children" | "index"> {
  /** The step it follows (0-based); without one, its place among the stepper's separators. */
  index?: number;
}
