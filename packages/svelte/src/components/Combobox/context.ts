// Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c5d34ca8068c6061
import type { ComboboxController } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Combobox shares with its parts. */
export const ComboboxContext = defineContext<
  CoreBinding<ComboboxController> & { inputElement: HTMLElement | null }
>("Combobox");

/** Combobox's items, which tell it of themselves. */
export const ComboboxItems = defineContext<Collection>("Combobox");
