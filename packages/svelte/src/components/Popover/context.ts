// Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b615e6ba7acaadd9
import type { PopoverController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Popover shares with its parts. */
export const PopoverContext = defineContext<
  CoreBinding<PopoverController> & {
    readonly side: "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: "start" | "center" | "end";
    readonly offset: number;
    readonly collisionPadding: number;
  }
>("Popover");
