// Generated from packages/core/src/blueprint/components/search-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 66322e9850f347ce
import type { InputProps } from "../Input/types.ts";

/**
 * An Input for searching: of type `search`, with a magnifier before it, and clearable unless
 * `clearable` is false. It takes every other prop of Input.
 */
export interface SearchInputProps extends Omit<InputProps, "clearable" | "type" | "startAddon"> {
  /** Shows a button that clears the input while it holds text. Default: true. */
  clearable?: boolean;
}
