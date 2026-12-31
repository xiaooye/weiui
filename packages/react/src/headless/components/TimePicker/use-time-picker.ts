import { createTimePickerController, type TimePickerController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseTimePickerOptions {
  /** The picker's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The chosen time at first (`HH:mm`, 24 hours), when the picker holds it itself. */
  defaultValue?: string | null;
  /** The chosen time, when the owner holds it; `null` for none. */
  value?: string | null;
  /** Called with the time a choice asks for, as `HH:mm`; `null` when it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** The earliest time, `HH:mm`. Later than `max`, the span goes over midnight. */
  min?: string;
  /** The latest time, `HH:mm`. */
  max?: string;
  /** Minutes from one time the lists offer to the next. Any minute can be typed. @default 5 */
  step?: number;
  /** Offers a button that clears the time. */
  clearable?: boolean;
  disabled?: boolean;
  /** The time can be read and submitted, not changed. */
  readOnly?: boolean;
  /** Names the field. */
  label?: string;
  /** The IDs of the elements that name the field, over `label`. */
  labelledBy?: string;
  /** The IDs of the elements that describe the field. */
  describedBy?: string;
  /** What the field reads with no time. @default the strings table's */
  placeholder?: string;
  /** @default the provider's */
  locale?: string;
}

/**
 * Core's time picker, bound to the calling component: the component renders again when the picker
 * changes, and the controller always reads the options of the latest render.
 */
export function useTimePicker(options: UseTimePickerOptions): TimePickerController {
  const generatedId = useId("time-picker");
  const latest = useLatest(options);
  const text = useLocalizedOptions("timePicker", options.locale);
  const [controller] = useCoreController(() =>
    createTimePickerController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (value) => latest.current.onValueChange?.(value),
      min: () => latest.current.min,
      max: () => latest.current.max,
      step: () => latest.current.step,
      clearable: () => latest.current.clearable ?? false,
      disabled: () => latest.current.disabled ?? false,
      readOnly: () => latest.current.readOnly ?? false,
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      describedBy: () => latest.current.describedBy,
      placeholder: () => latest.current.placeholder,
    }),
  );
  return controller;
}
