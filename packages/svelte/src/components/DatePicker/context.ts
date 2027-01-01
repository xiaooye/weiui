// Generated from packages/core/src/blueprint/components/date-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated d3fc2b110a3e5cc8
import type {
  CalendarGranularity,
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
    readonly granularity: CalendarGranularity;
    readonly openEnded: boolean;
    readonly min: Date | undefined;
    readonly max: Date | undefined;
    readonly isDateDisabled: ((date: Date) => boolean) | undefined;
    readonly variant: "trigger" | "input";
    readonly presets: readonly DatePickerPreset[] | undefined;
    readonly firstDayOfWeek: CalendarWeekday;
    readonly monthChoice: boolean;
    readonly locale: string | undefined;
    readonly onInteractOutside: ((event: MouseEvent) => void) | undefined;
  }
>("DatePicker");
