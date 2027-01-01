// Generated from packages/core/src/blueprint/components/calendar.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated b7a7aed2ff9a7612
import {
  type CalendarController,
  type CalendarDayState,
  type CalendarGranularity,
  type CalendarMode,
  type CalendarRange,
  type CalendarWeek,
  type CalendarWeekday,
  createCalendarController,
  readDirection,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { ownerHeld } from "../binding/diagnostics";
import { useFocusApply, useSync } from "../binding/page";
import { partProps } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";

export const CalendarContext =
  /* @__PURE__ */ createContext<BindingOf<CalendarController>>("Calendar");

export const Calendar = /* @__PURE__ */ defineComponent({
  name: "WuiCalendar",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    mode: { type: String as PropType<CalendarMode>, default: "single" },
    granularity: { type: String as PropType<CalendarGranularity>, default: "day" },
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: Object as PropType<Date | null> },
    /** The chosen day at first, when the calendar holds it itself. */
    defaultValue: { type: Object as PropType<Date | null> },
    /** The owner's span, in range mode, for an owner that holds it itself. */
    range: { type: Array as unknown as PropType<CalendarRange> },
    /**
     * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
     * With `openEnded`, also with a span of one end, the other `null`.
     */
    onRangeChange: { type: Function as PropType<(range: CalendarRange) => void> },
    /** A span may have one end only: the first choice is reported at once. */
    openEnded: { type: Boolean, default: false },
    /** The earliest day that can be chosen. Its time of day does not count. */
    min: { type: Object as PropType<Date> },
    /** The latest day that can be chosen. Its time of day does not count. */
    max: { type: Object as PropType<Date> },
    /** Rules out further days, one at a time. */
    isDateDisabled: { type: Function as PropType<(date: Date) => boolean> },
    /** Rules out every day. */
    disabled: Boolean,
    /** The weekday the grid's rows start on. */
    firstDayOfWeek: { type: Number as PropType<CalendarWeekday>, default: 0 },
    /** Names the calendar. */
    label: String,
    /**
     * The first and the last year the year choice offers. Of a span of more than 150 years it
     * lists those within 50 of the year on show, then every tenth up to 200 away, then every
     * hundredth: choosing one brings the years around it.
     */
    yearRange: { type: Array as unknown as PropType<readonly [number, number]> },
    /**
     * The header offers the month and the year as two choices (`getMonthSelectProps`,
     * `getYearSelectProps`) instead of a title. The grid, which a title would name, is named by
     * the month itself then.
     */
    monthChoice: { type: Boolean, default: false },
    /** Focus goes to the focused day as soon as the runtime has first rendered it. */
    autoFocus: Boolean,
    /** The BCP 47 locale its month and weekday names follow. Default: the provider's. */
    locale: String,
  },
  emits: { "update:modelValue": (_value: Date | null) => true },
  slots: Object as SlotsType<{
    day?: (scope: {
      date: NonNullable<
        NonNullable<
          NonNullable<readonly CalendarWeek[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "days" extends keyof Each
              ? Each["days"]
              : undefined
            : never
          : never
      > extends readonly (infer Each)[]
        ? Each
        : unknown;
      state: CalendarDayState;
    }) => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const element = ref<HTMLElement | null>(null);
    ownerHeld("Calendar", props, ["modelValue"]);
    const binding = bindController(() =>
      createCalendarController({
        id: props.id ?? generatedId,
        mode: () => props.mode,
        granularity: () => props.granularity,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        range: () => props.range,
        get onRangeChange() {
          return props.onRangeChange;
        },
        openEnded: () => props.openEnded,
        min: () => props.min,
        max: () => props.max,
        get isDateDisabled() {
          return props.isDateDisabled;
        },
        disabled: () => props.disabled,
        firstDayOfWeek: () => props.firstDayOfWeek,
        label: () => props.label,
        yearRange: () => props.yearRange,
        monthChoice: () => props.monthChoice,
        autoFocus: props.autoFocus,
        direction: readDirection,
        locale: () => props.locale ?? env().locale,
        strings: () => env().strings?.calendar,
      }),
    );
    CalendarContext.provide(binding);
    useSync(
      () => props.modelValue ?? binding.read().getValue(),
      (value) => binding.controller.followValue(value),
    );
    useFocusApply(
      () => binding.state.value.focusPending,
      () => element.value,
      { call: (element) => binding.controller.applyFocus(element) },
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(controller.getRootProps(), attrs),
          ref: element,
          class: ["wui-calendar", attrs.class],
        },
        [
          h("div", { ...partProps(controller.getHeaderProps()), class: "wui-calendar__header" }, [
            h(
              "button",
              { ...partProps(controller.getPreviousTriggerProps()), class: "wui-calendar__nav" },
              "‹",
            ),
            props.monthChoice
              ? h("div", { class: "wui-calendar__dropdowns" }, [
                  !(props.granularity === "month")
                    ? h(
                        "select",
                        {
                          ...partProps(controller.getMonthSelectProps()),
                          class: "wui-calendar__select",
                        },
                        controller
                          .getMonthOptions()
                          .map((option) =>
                            h(Fragment, { key: option?.month }, [
                              h("option", { value: option?.month }, option?.label),
                            ]),
                          ),
                      )
                    : null,
                  h(
                    "select",
                    {
                      ...partProps(controller.getYearSelectProps()),
                      class: "wui-calendar__select",
                    },
                    controller
                      .getYearOptions()
                      .map((year) =>
                        h(Fragment, { key: year }, [h("option", { value: year }, year)]),
                      ),
                  ),
                ])
              : h(
                  "span",
                  { ...partProps(controller.getTitleProps()), class: "wui-calendar__title" },
                  controller.getMonthLabel(),
                ),
            h(
              "button",
              { ...partProps(controller.getNextTriggerProps()), class: "wui-calendar__nav" },
              "›",
            ),
          ]),
          h("table", { ...partProps(controller.getGridProps()), class: "wui-calendar__grid" }, [
            !(props.granularity === "month")
              ? h(
                  "thead",
                  null,
                  h(
                    "tr",
                    null,
                    controller.getWeekdays().map((weekday) =>
                      h(Fragment, { key: weekday?.day }, [
                        h(
                          "th",
                          {
                            ...partProps(controller.getWeekdayProps(weekday)),
                            class: "wui-calendar__weekday",
                          },
                          weekday?.label,
                        ),
                      ]),
                    ),
                  ),
                )
              : null,
            h(
              "tbody",
              null,
              controller.getWeeks().map((week) =>
                h(Fragment, { key: week?.key }, [
                  h(
                    "tr",
                    null,
                    (week?.days ?? []).map((date) =>
                      h(Fragment, { key: date?.toISOString() }, [
                        h(
                          "td",
                          {
                            ...partProps(controller.getCellProps(date)),
                            class: "wui-calendar__day",
                          },
                          h(
                            "button",
                            {
                              ...partProps(controller.getDayProps(date)),
                              class: "wui-calendar__day-btn",
                            },
                            slots.day?.({ date: date, state: controller.getDayState(date) }) ??
                              controller.getDayLabel(date),
                          ),
                        ),
                      ]),
                    ),
                  ),
                ]),
              ),
            ),
          ]),
        ],
      );
    };
  },
});
