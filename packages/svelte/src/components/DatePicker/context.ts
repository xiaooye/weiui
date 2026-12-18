// Generated from packages/core/src/blueprint/components/date-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 59c08536e4959a61
import type {
  CalendarMode,
  CalendarWeekday,
  DatePickerController,
  DatePickerPreset,
} from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What DatePicker shares with its parts. */
export const DatePickerContext = defineContext<
  CoreBinding<DatePickerController> & {
    controlElement: HTMLElement | null;
    inputWrapperElement: HTMLElement | null;
    triggerElement: HTMLElement | null;
    readonly mode: CalendarMode;
    readonly min: Date | undefined;
    readonly max: Date | undefined;
    readonly isDateDisabled: ((date: Date) => boolean) | undefined;
    readonly variant: "trigger" | "input";
    readonly presets: readonly DatePickerPreset[] | undefined;
    readonly firstDayOfWeek: CalendarWeekday;
    readonly monthChoice: boolean;
    readonly locale: string | undefined;
  }
>("DatePicker");
