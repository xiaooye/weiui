// Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 55cc21dbf45cab8c
import type { SpeedDialController, SpeedDialDirection } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What SpeedDial shares with its parts. */
export const SpeedDialContext = defineContext<
  CoreBinding<SpeedDialController> & {
    rootElement: HTMLElement | null;
    triggerElement: HTMLElement | null;
    readonly direction: SpeedDialDirection;
  }
>("SpeedDial");

/** SpeedDialMenu's items, which tell it of themselves. */
export const SpeedDialMenuItems = defineContext<Collection>("SpeedDialMenu");
