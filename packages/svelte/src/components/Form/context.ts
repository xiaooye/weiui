// Generated from packages/core/src/blueprint/components/form.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 811cca9e9e084847
import type { FormOutput, FormValidationController, StandardSchemaV1 } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Form shares with its parts. */
export const FormContext =
  defineContext<CoreBinding<FormValidationController<FormOutput<StandardSchemaV1 | undefined>>>>(
    "Form",
  );
