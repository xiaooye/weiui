/*
 * A date picker: a button reading the date (or a field to type one into, `variant="input"`) that
 * pops up a dialog holding the presets and a calendar. A day or a preset chosen closes it; focus
 * goes back to the button, or the field, when it went with the popup. The date goes to a form as
 * `YYYY-MM-DD`, under `name`.
 */
import {
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  core,
  defined,
  each,
  el,
  element,
  empty,
  eq,
  fallback,
  from,
  get,
  ifElse,
  item,
  list,
  method,
  type Node,
  not,
  prop,
  provided,
  rootProp,
  slot,
  state,
  targetValue,
  text,
  use,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";

/** The button that clears the date, beside the control while there is one to clear. */
const clearButton: Node = when(call("canClear"), [
  el("button", { part: "clear", class: ["wui-date-picker__clear"], children: ["×"] }),
]);

/** The button that has a span begin, or end, with the one day chosen. */
const openEnd = (end: "start" | "end"): Node =>
  el("button", {
    part: "openEnd",
    args: [end],
    class: ["wui-date-picker__preset"],
    children: [text(call("getOpenEndLabel", end))],
  });

/** The presets offered, none while there are none. */
const presets = fallback(rootProp("presets"), list());

const placeholder = call("getPlaceholder");

/** The date as its form carries it (`YYYY-MM-DD`, or a span's two), as text. */
const hiddenValue = core(
  "formValueText",
  get(get(call("getHiddenInputProps", prop("name")), "attributes"), "value"),
);

export const datePicker = blueprint({
  name: "DatePicker",
  controller: "DatePicker",
  options: {
    value: asModel({ current: call("getValue") }),
    mode: asProp({ default: "single" }),
    granularity: asProp(),
    range: asProp(),
    onRangeChange: asProp(),
    openEnded: asProp(),
    disabled: asProp(),
    readOnly: asProp(),
    // Its `label`, else the `aria-label` written on it; the attributes that name and describe it,
    // written on it: the trigger's, or the field's.
    label: from(fallback(prop("label"), attr("aria-label"))),
    labelledBy: from(attr("aria-labelledby")),
    describedBy: from(attr("aria-describedby")),
    placeholder: asProp(),
    clearable: asProp(),
    min: asProp(),
    max: asProp(),
    isDateDisabled: asProp(),
    // The provider's, unless the picker is given its own (React's `locale`).
    locale: from(fallback(prop("locale"), provided("locale"))),
  },
  parts: {
    DatePicker: {
      tag: "div",
      part: "root",
      class: ["wui-date-picker"],
      props: {
        variant: {
          type: { oneOf: ["trigger", "input"] },
          default: "trigger",
          description:
            "`trigger`: a button reading the date. `input`: a field the date is typed into, popping up the calendar as it takes focus.",
        },
        label: {
          type: "string",
          description:
            "Names the trigger, or the field. Without it, the `aria-label` written on the picker.",
        },
        presets: {
          type: { core: "readonly DatePickerPreset[]" },
          description: "Dates (or spans) offered above the calendar, each a button that sets it.",
        },
        firstDayOfWeek: {
          type: { core: "CalendarWeekday" },
          default: 0,
          description: "The weekday the calendar's rows start on. Default: Sunday.",
        },
        monthChoice: {
          type: "boolean",
          default: false,
          description: "The calendar offers the month and the year as two choices.",
        },
        name: {
          type: "string",
          description:
            "The name the date is submitted under with a form, as `YYYY-MM-DD`; a month as `YYYY-MM`.",
        },
        form: {
          type: "string",
          description: "The ID of the form the date is submitted with, when not the one it is in.",
        },
        locale: {
          type: "string",
          description: "The BCP 47 locale its date and calendar follow. Default: the provider's.",
        },
      },
      // The form hears of each change.
      effects: [formAnchorEffect(hiddenValue)],
      // Into the calendar on ArrowDown from the field; back to the control as the popup closes.
      focus: { apply: { when: not(eq(state("focusPending"), null)), call: "applyFocus" } },
      children: [
        el("div", {
          ref: "control",
          children: [
            when(
              eq(prop("variant"), "input"),
              [
                el("div", {
                  ref: "inputWrapper",
                  class: ["wui-date-picker__input-wrapper"],
                  children: [
                    el("input", {
                      part: "input",
                      class: ["wui-date-picker__input"],
                      attrs: { placeholder },
                      // Where a person, and assistive technology, meet the picker.
                      validity: formValidity(prop("name")),
                      on: { input: call("input", targetValue) },
                      children: [],
                    }),
                    clearButton,
                  ],
                }),
              ],
              [
                el("div", {
                  class: ["wui-date-picker__trigger-row"],
                  children: [
                    el("button", {
                      part: "trigger",
                      ref: "trigger",
                      class: ["wui-date-picker__trigger"],
                      validity: formValidity(prop("name")),
                      children: [
                        when(
                          not(eq(call("getText"), "")),
                          [text(call("getText"))],
                          [
                            el("span", {
                              class: ["wui-date-picker__placeholder"],
                              children: [text(placeholder)],
                            }),
                          ],
                        ),
                      ],
                    }),
                    clearButton,
                  ],
                }),
              ],
            ),
            when(defined(prop("name")), [
              el("input", {
                part: "hiddenInput",
                args: [prop("name")],
                attrs: { form: prop("form") },
                children: [],
              }),
            ]),
            // As React's: the form knows the date by an unnamed input that speaks for the control.
            formAnchor("date-picker", {
              value: hiddenValue,
              control: ifElse(
                eq(prop("variant"), "input"),
                get(get(call("getInputProps"), "attributes"), "id"),
                get(get(call("getTriggerProps"), "attributes"), "id"),
              ),
              form: prop("form"),
              // A form's reset brings back the picker's first date.
              reset: call("reset"),
            }),
            // What the consumer puts above the presets and the calendar.
            when(call("isOpen"), [
              use("DatePickerContent", { children: [slot({ name: "topSlot" })] }),
            ]),
          ],
        }),
      ],
    },
    DatePickerContent: {
      description:
        "The popup, which the date picker renders itself while open: its presets, then the calendar.",
      tag: "div",
      part: "content",
      class: ["wui-date-picker__dropdown"],
      // Placed below the field, or the button; in the top layer where the browser has one.
      layer: {
        anchor: ifElse(
          eq(rootProp("variant"), "input"),
          element("inputWrapper"),
          element("trigger"),
        ),
        offset: 4,
        dismiss: method("close"),
      },
      // The button and the field are the picker's own: their click is what opens and closes it.
      outsidePress: [element("control")],
      asks: {
        onInteractOutside: {
          before: "outsidePress",
          fromRoot: true,
          description:
            "Called when a press lands outside the calendar and the date control. Call `event.preventDefault()` to keep it open.",
        },
      },
      children: [
        slot(),
        when(not(empty(presets)), [
          el("div", {
            part: "presets",
            class: ["wui-date-picker__presets"],
            children: [
              each(
                presets,
                "preset",
                [
                  el("button", {
                    part: "preset",
                    args: [get(item("preset"), "value")],
                    class: ["wui-date-picker__preset"],
                    children: [text(get(item("preset"), "label"))],
                  }),
                ],
                get(item("preset"), "label"),
              ),
            ],
          }),
        ]),
        use("Calendar", {
          props: {
            value: call("getValue"),
            range: call("getRange"),
            mode: rootProp("mode"),
            granularity: rootProp("granularity"),
            openEnded: rootProp("openEnded"),
            locale: rootProp("locale"),
            // Opened from the button, focus goes to the chosen day, or today.
            autoFocus: not(eq(rootProp("variant"), "input")),
            min: rootProp("min"),
            max: rootProp("max"),
            isDateDisabled: rootProp("isDateDisabled"),
            firstDayOfWeek: rootProp("firstDayOfWeek"),
            monthChoice: rootProp("monthChoice"),
          },
          on: { valueChange: method("choose"), rangeChange: method("chooseRange") },
        }),
        // A span of one end: the day chosen first, as its start or as its end.
        when(not(eq(call("getOpenDay"), null)), [
          el("div", {
            class: ["wui-date-picker__presets"],
            children: [openEnd("start"), openEnd("end")],
          }),
        ]),
      ],
    },
  },
});
