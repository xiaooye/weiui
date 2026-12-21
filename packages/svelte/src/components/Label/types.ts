// Generated from packages/core/src/blueprint/components/label.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c0d0c3b48024c372
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A control's visible label. */
export interface LabelProps
  extends Omit<SvelteHTMLElements["label"], "children" | "required" | "size" | "disabled"> {
  /** Shows a required mark ("*") after the text. */
  required?: boolean;
  /** Its size. */
  size?: "sm" | "md" | "lg";
  /** Dims it, for a disabled control. */
  disabled?: boolean;
  /** The content. */
  children?: Snippet;
}
