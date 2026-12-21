// Generated from packages/core/src/blueprint/components/bottom-nav.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f5e749e40da2a749
import { defineContext } from "../../binding/core.svelte.ts";

/** What BottomNav gives the parts inside it. */
export const BottomNavContext = defineContext<{
  readonly value: string | undefined;
  readonly setValue: (next: string) => void;
}>("BottomNav");
