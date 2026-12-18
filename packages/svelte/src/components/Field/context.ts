// Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 1b07a26d5c127b35
import type { FieldController } from "@weiui/core";
import type { Presence } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Field shares with its parts. */
export const FieldContext = defineContext<
  CoreBinding<FieldController> & { readonly hasFieldDescription: Presence }
>("Field");
