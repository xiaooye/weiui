// Generated from packages/core/src/blueprint/components/multi-select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f8357a0f421a1eb2
import type { MultiSelectController, MultiSelectOption } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What MultiSelect shares with its parts. */
export const MultiSelectContext = defineContext<
  CoreBinding<MultiSelectController<MultiSelectOption>> & {
    containerElement: HTMLElement | null;
    triggerElement: HTMLElement | null;
    readonly label: string | undefined;
    readonly loading: boolean;
    readonly selectAll: boolean;
  }
>("MultiSelect");
