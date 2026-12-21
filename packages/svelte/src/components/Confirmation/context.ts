// Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 728159ed96e5ed7d
import type { ConfirmationController } from "@weiui/core/ai";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Confirmation shares with its parts. */
export const ConfirmationContext = defineContext<
  CoreBinding<ConfirmationController> & {
    readonly title: string;
    readonly description: string | undefined;
  }
>("Confirmation");
