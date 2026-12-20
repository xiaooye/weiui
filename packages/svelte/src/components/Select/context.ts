// Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 0d1695e60eb47b45
import type { SelectController } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Select shares with its parts. */
export const SelectContext = defineContext<
  CoreBinding<SelectController> & {
    triggerElement: HTMLElement | null;
    readonly name: string | undefined;
    readonly disabled: boolean;
    readonly ariaDescribedbyAttribute: string | null | undefined;
    readonly ariaLabelAttribute: string | null | undefined;
    readonly ariaLabelledbyAttribute: string | null | undefined;
  }
>("Select");

/** Select's items, which tell it of themselves. */
export const SelectItems = defineContext<Collection>("Select");
