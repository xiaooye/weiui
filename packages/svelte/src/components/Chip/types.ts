// Generated from packages/core/src/blueprint/components/chip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 683dfa47a8b6b316
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ChipProps
  extends Omit<
    SvelteHTMLElements["button"],
    "children" | "disabled" | "color" | "size" | "variant" | "onRemove" | "icon"
  > {
  /** Out of reach: no press and no remove button. */
  disabled?: boolean;
  /** @remarks Semantic color of the chip. */
  color?: "default" | "primary" | "success" | "warning" | "destructive";
  /** @remarks Chip height, padding and typography scale. */
  size?: "sm" | "md" | "lg";
  /** @remarks Filled or outlined appearance of the chip. */
  variant?: "filled" | "outlined";
  onRemove?: () => void;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
}
