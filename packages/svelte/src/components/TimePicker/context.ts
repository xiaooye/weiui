// Generated from packages/core/src/blueprint/components/time-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 24ad4f447c1e17c5
import type { TimePickerController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What TimePicker shares with its parts. */
export const TimePickerContext = defineContext<
  CoreBinding<TimePickerController> & { controlElement: HTMLElement | null }
>("TimePicker");
