// Generated from packages/core/src/blueprint/components/radio-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 142149e78c3af81e
import type { RadioGroupController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What RadioGroup shares with its parts. */
export const RadioGroupContext = defineContext<
  CoreBinding<RadioGroupController> & { readonly defaultValue: string | undefined }
>("RadioGroup");
