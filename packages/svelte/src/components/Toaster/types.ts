// Generated from packages/core/src/blueprint/components/toaster.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated ab04af832271d169
import type { ToastPosition } from "@weiui/core";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ToasterProps extends Omit<SvelteHTMLElements["div"], "children" | "position"> {
  position?: ToastPosition;
}
