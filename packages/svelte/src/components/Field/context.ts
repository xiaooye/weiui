// Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 8990a1f7e31b620e
import type { FieldController } from "@weiui/core";
import type { Presence } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Field shares with its parts. */
export const FieldContext = defineContext<
  CoreBinding<FieldController> & {
    readonly hasFieldDescription: Presence;
    readonly hasFieldLabel: Presence;
  }
>("Field");
