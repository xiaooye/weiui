// Generated from packages/core/src/blueprint/components/progress-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c9a4ac08d04cadb6
import type { SvelteHTMLElements } from "svelte/elements";

/** How far along a task is, or that it is under way. */
export interface ProgressBarProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "value" | "max" | "size" | "color" | "indeterminate" | "label" | "showLabel"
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
}
