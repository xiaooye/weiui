// Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated c9fd2a21d3f64c35
import type { ToggleGroupController } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What ToggleGroup shares with its parts. */
export const ToggleGroupContext = defineContext<CoreBinding<ToggleGroupController>>("ToggleGroup");

/** What each ToggleGroupItem declares, as ToggleGroup hands it to Core. */
export interface ToggleGroupItemFields {
  readonly value: string;
}

/** ToggleGroup's items, which tell it of themselves. */
export const ToggleGroupItems = defineContext<Collection<ToggleGroupItemFields>>("ToggleGroup");
