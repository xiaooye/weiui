import {
  type CalendarRange,
  createDatePickerController,
  type DatePickerController,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseDatePickerOptions {
  /** The picker's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** "single" for a date, "range" for a span. @default "single" */
  mode?: "single" | "range";
  /** "month" for a whole month, as its first day. @default "day" */
  granularity?: "day" | "month";
  /** The chosen date at first, when the picker holds it itself. */
  defaultValue?: Date | null;
  /** The chosen date, when the owner holds it. */
  value?: Date | null;
  /** Called with the date a choice asks for; `null` when it is cleared. */
  onValueChange?: (date: Date | null) => void;
  /** The chosen span, when the owner holds it, in range mode. */
  range?: CalendarRange;
  /** Called with a span once both of its ends are chosen. */
  onRangeChange?: (range: CalendarRange) => void;
  /** A span may have one end only, the other `null`. */
  openEnded?: boolean;
  disabled?: boolean;
  /** The date can be read and submitted, not changed. */
  readOnly?: boolean;
  /** Names the trigger, or the field. */
  label?: string;
  /** The IDs of the elements that name the trigger, or the field, over `label`. */
  labelledBy?: string;
  /** The IDs of the elements that describe the trigger, or the field. */
  describedBy?: string;
  /** What the trigger, or the field, reads with no date. @default the strings table's */
  placeholder?: string;
  /** @default "en-US" */
  locale?: string;
  /** Offers a button that clears the date. */
  clearable?: boolean;
  /** The earliest date that can be chosen; typed dates are held to it too. */
  min?: Date;
  /** The latest date that can be chosen; typed dates are held to it too. */
  max?: Date;
  /** Rules out any other date; typed dates are held to it too. */
  isDateDisabled?: (date: Date) => boolean;
}

/**
 * Core's date picker, bound to the calling component: the component renders again when the picker
 * changes, and the controller always reads the options of the latest render.
 */
export function useDatePicker(options: UseDatePickerOptions): DatePickerController {
  const generatedId = useId("date-picker");
  const latest = useLatest(options);
  const text = useLocalizedOptions("datePicker", options.locale);
  const [controller] = useCoreController(() =>
    createDatePickerController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      mode: () => latest.current.mode ?? "single",
      granularity: () => latest.current.granularity ?? "day",
      // A `null` from an owner who meant no value has always left the picker to itself.
      value: () => latest.current.value ?? undefined,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      range: () => latest.current.range,
      onRangeChange: (range) => latest.current.onRangeChange?.(range),
      openEnded: () => latest.current.openEnded ?? false,
      readOnly: () => latest.current.readOnly ?? false,
      disabled: () => latest.current.disabled ?? false,
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      describedBy: () => latest.current.describedBy,
      placeholder: () => latest.current.placeholder,
      clearable: () => latest.current.clearable ?? false,
      min: () => latest.current.min,
      max: () => latest.current.max,
      isDateDisabled: (date) => latest.current.isDateDisabled?.(date) === true,
    }),
  );
  return controller;
}
