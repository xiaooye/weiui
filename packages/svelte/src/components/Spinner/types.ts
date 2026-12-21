// Generated from packages/core/src/blueprint/components/spinner.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 32d55ec950b44bfb
import type { SvelteHTMLElements } from "svelte/elements";

/** Says that something is in progress, and how it is named to a reader. */
export interface SpinnerProps
  extends Omit<SvelteHTMLElements["div"], "children" | "size" | "label" | "color"> {
  /** Its size. */
  size?: "sm" | "md" | "lg";
  /** What a reader hears. Default: the strings table's `spinner.label`. */
  label?: string;
  /** Its colour; `default` is the text's. */
  color?: "default" | "primary" | "success" | "warning" | "destructive";
}
