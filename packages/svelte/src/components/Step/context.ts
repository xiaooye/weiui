// Generated from packages/core/src/blueprint/components/stepper.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a6c3c28cfe81d37e
import type { StepperController } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Step shares with its parts. */
export const StepContext = defineContext<CoreBinding<StepperController>>("Step");

/** Stepper's items, which tell it of themselves. */
export const StepperItems = defineContext<Collection>("Stepper");
