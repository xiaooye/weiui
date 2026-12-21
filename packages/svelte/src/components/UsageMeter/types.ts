// Generated from packages/core/src/blueprint/components/ai/usage-meter.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 70455fc5a9269eb4
import type { UsageThresholds } from "@weiui/core/ai";
import type { SvelteHTMLElements } from "svelte/elements";

export interface UsageMeterProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "id" | "used" | "max" | "label" | "thresholds" | "valueText" | "compact"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  used: number;
  max: number;
  label?: string;
  thresholds?: UsageThresholds;
  /** What assistive technology reads for the value. */
  valueText?: string;
  /** Whether the visible value is short ("12K / 200K"). */
  compact?: boolean;
}
