// Generated from packages/core/src/blueprint/components/date-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b9ba3b067d857f5d
import type {
  CalendarGranularity,
  CalendarMode,
  CalendarRange,
  CalendarWeekday,
  DatePickerPreset,
} from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface DatePickerProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "mode"
    | "granularity"
    | "value"
    | "defaultValue"
    | "range"
    | "onRangeChange"
    | "openEnded"
    | "disabled"
    | "readOnly"
    | "placeholder"
    | "clearable"
    | "min"
    | "max"
    | "isDateDisabled"
    | "variant"
    | "label"
    | "presets"
    | "firstDayOfWeek"
    | "monthChoice"
    | "name"
    | "form"
    | "locale"
    | "onInteractOutside"
    | "onValueChange"
    | "topSlot"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  mode?: CalendarMode;
  granularity?: CalendarGranularity;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: Date | null;
  /** The chosen date at first, when the picker holds it itself. */
  defaultValue?: Date | null;
  /** The owner's span, in range mode, for an owner that holds it itself. */
  range?: CalendarRange;
  /**
   * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
   * With `openEnded`, also with a span of one end, and cleared with none: the others are `null`.
   */
  onRangeChange?: (range: CalendarRange) => void;
  /**
   * A span may have one end only: after the first day the popup offers it as the start or as the
   * end of a span with no other.
   */
  openEnded?: boolean;
  disabled?: boolean;
  /** The date can be read and submitted, not changed. */
  readOnly?: boolean;
  /** What the trigger, or the field, reads with no date. */
  placeholder?: string;
  /** Offers a button that clears the date. */
  clearable?: boolean;
  /** The earliest date that can be chosen, by the day: typed text before it is not taken either. */
  min?: Date;
  /** The latest date that can be chosen, by the day. */
  max?: Date;
  /** A rule ruling out any other date: typed text for one is not taken either. */
  isDateDisabled?: (date: Date) => boolean;
  /**
   * `trigger`: a button reading the date. `input`: a field the date is typed into, popping up the
   * calendar as it takes focus.
   */
  variant?: "trigger" | "input";
  /** Names the trigger, or the field. Without it, the `aria-label` written on the picker. */
  label?: string;
  /** Dates (or spans) offered above the calendar, each a button that sets it. */
  presets?: readonly DatePickerPreset[];
  /** The weekday the calendar's rows start on. Default: Sunday. */
  firstDayOfWeek?: CalendarWeekday;
  /** The calendar offers the month and the year as two choices. */
  monthChoice?: boolean;
  /** The name the date is submitted under with a form, as `YYYY-MM-DD`; a month as `YYYY-MM`. */
  name?: string;
  /** The ID of the form the date is submitted with, when not the one it is in. */
  form?: string;
  /** The BCP 47 locale its date and calendar follow. Default: the provider's. */
  locale?: string;
  /**
   * Called when a press lands outside the calendar and the date control. Call
   * `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: Date | null) => void;
  /** The content of its topSlot slot. */
  topSlot?: Snippet;
}

/** The popup, which the date picker renders itself while open: its presets, then the calendar. */
export interface DatePickerContentProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}
