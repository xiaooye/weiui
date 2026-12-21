// Generated from packages/core/src/blueprint/components/splitter.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b51149c72a9010dc
import type { SplitterController } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Splitter shares with its parts. */
export const SplitterContext = defineContext<CoreBinding<SplitterController>>("Splitter");

/** What each SplitterPanel declares, as Splitter hands it to Core. */
export interface SplitterPanelFields {
  readonly minSize: number;
  readonly maxSize: number;
  readonly defaultSize: number | undefined;
  readonly collapsible: boolean;
  readonly collapsedSize: number;
  readonly label: string | undefined;
}

/** Splitter's items, which tell it of themselves. */
export const SplitterItems = defineContext<Collection<SplitterPanelFields>>("Splitter");
