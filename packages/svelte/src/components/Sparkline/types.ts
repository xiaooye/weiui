// Generated from packages/core/src/blueprint/components/sparkline.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 1449a083079fd411
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * One series over time as a small line, as wide as its room. Name it with `label`: a screen
 * reader hears its first, last and lowest value.
 */
export interface SparklineProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "values"
    | "labels"
    | "shape"
    | "interactive"
    | "target"
    | "targetStep"
    | "label"
    | "formatValue"
    | "height"
    | "color"
    | "filled"
    | "onTargetChange"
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
  onTargetChange?: (target: number) => void;
}
