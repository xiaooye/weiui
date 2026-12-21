// Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f967989d057c47c1
import type { AutocompleteController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What AutoComplete shares with its parts. */
export const AutoCompleteContext = defineContext<
  CoreBinding<AutocompleteController> & {
    inputElement: HTMLElement | null;
    wrapperElement: HTMLElement | null;
    readonly onInteractOutside: ((event: MouseEvent) => void) | undefined;
  }
>("AutoComplete");
