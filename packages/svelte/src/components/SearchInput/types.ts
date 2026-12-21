// Generated from packages/core/src/blueprint/components/search-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated ca144aebda628676
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * An Input for searching: of type `search`, with a magnifier before it, and clearable unless
 * `clearable` is false. It takes every other prop of Input.
 */
export interface SearchInputProps
  extends Omit<SvelteHTMLElements["div"], "children" | "clearable"> {
  /** Shows a button that clears the input while it holds text. Default: true. */
  clearable?: boolean;
}
