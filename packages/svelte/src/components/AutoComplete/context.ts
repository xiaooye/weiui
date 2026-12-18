// Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 0b16d4d5c94ca345
import type { AutocompleteController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What AutoComplete shares with its parts. */
export const AutoCompleteContext = defineContext<
  CoreBinding<AutocompleteController> & {
    inputElement: HTMLElement | null;
    wrapperElement: HTMLElement | null;
  }
>("AutoComplete");
