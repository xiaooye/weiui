// Generated from packages/core/src/blueprint/components/chip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 3fc1ea9bf9b9cf78
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ChipProps
  extends Omit<
    SvelteHTMLElements["button"],
    "children" | "disabled" | "color" | "size" | "variant" | "onRemove" | "icon"
  > {
  /** Out of reach: no press and no remove button. */
  disabled?: boolean;
  color?: "default" | "primary" | "success" | "warning" | "destructive";
  size?: "sm" | "md" | "lg";
  variant?: "filled" | "outlined";
  onRemove?: () => void;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
}
