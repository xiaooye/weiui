// Generated from packages/core/src/blueprint/components/kbd.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated d625d683e1af554c
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A key, or a shortcut, as the keyboard shows it. */
export interface KbdProps extends Omit<SvelteHTMLElements["kbd"], "children" | "shortcut"> {
  /**
   * A shortcut to show, as `"mod+k"` or `"shift+?"`: `mod` is ⌘ on Apple platforms and Ctrl
   * elsewhere, decided on the client once hydrated. A reader hears every key by name. Without it,
   * the content is shown as it is.
   */
  shortcut?: string;
  /** The content. */
  children?: Snippet;
}
