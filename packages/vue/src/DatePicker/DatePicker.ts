// Generated from packages/core/src/blueprint/components/date-picker.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated 3290c56125beafa3
import {
  announceFormValue,
  type CalendarGranularity,
  type CalendarMode,
  type CalendarRange,
  type CalendarWeekday,
  createDatePickerController,
  type DatePickerController,
  type DatePickerPreset,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  showOverlay,
} from "@weiui/core";
import {
  defineComponent,
  Fragment,
  h,
  type PropType,
  type Ref,
  ref,
  type SlotsType,
  useId,
  type VNode,
} from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import {
  useFocusApply,
  useFormReset,
  useOutsidePress,
  useOverlayLayer,
  useSync,
} from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { Calendar } from "../Calendar/Calendar";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const DatePickerContext = /* @__PURE__ */ createContext<
  BindingOf<DatePickerController> & {
    readonly control: Ref<HTMLElement | null>;
    readonly inputWrapper: Ref<HTMLElement | null>;
    readonly trigger: Ref<HTMLElement | null>;
    readonly mode: () => CalendarMode;
    readonly granularity: () => CalendarGranularity;
    readonly openEnded: () => boolean;
    readonly min: () => Date | undefined;
    readonly max: () => Date | undefined;
    readonly isDateDisabled: () => ((date: Date) => boolean) | undefined;
    readonly variant: () => "trigger" | "input";
    readonly presets: () => readonly DatePickerPreset[] | undefined;
    readonly firstDayOfWeek: () => CalendarWeekday;
    readonly monthChoice: () => boolean;
    readonly locale: () => string | undefined;
    readonly onInteractOutside: () => ((event: MouseEvent) => void) | undefined;
  }
>("DatePicker");

export const DatePicker = /* @__PURE__ */ defineComponent({
  name: "WuiDatePicker",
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
    /** The chosen date at first, when the picker holds it itself. */
    defaultValue: { type: Object as PropType<Date | null> },
    /** The owner's span, in range mode, for an owner that holds it itself. */
    range: { type: Array as unknown as PropType<CalendarRange> },
    /**
     * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
     * With `openEnded`, also with a span of one end, and cleared with none: the others are
     * `null`.
     */
    onRangeChange: { type: Function as PropType<(range: CalendarRange) => void> },
    /**
     * A span may have one end only: after the first day the popup offers it as the start or as
     * the end of a span with no other.
     */
    openEnded: { type: Boolean, default: false },
    disabled: Boolean,
    /** The date can be read and submitted, not changed. */
    readOnly: Boolean,
    /** What the trigger, or the field, reads with no date. */
    placeholder: String,
    /** Offers a button that clears the date. */
    clearable: { type: Boolean, default: false },
    /**
     * The earliest date that can be chosen, by the day: typed text before it is not taken either.
     */
    min: { type: Object as PropType<Date> },
    /** The latest date that can be chosen, by the day. */
    max: { type: Object as PropType<Date> },
    /** A rule ruling out any other date: typed text for one is not taken either. */
    isDateDisabled: { type: Function as PropType<(date: Date) => boolean> },
    /**
     * `trigger`: a button reading the date. `input`: a field the date is typed into, popping up
     * the calendar as it takes focus.
     */
    variant: { type: String as PropType<"trigger" | "input">, default: "trigger" },
    /** Names the trigger, or the field. Without it, the `aria-label` written on the picker. */
    label: String,
    /** Dates (or spans) offered above the calendar, each a button that sets it. */
    presets: { type: Array as PropType<readonly DatePickerPreset[]> },
    /** The weekday the calendar's rows start on. Default: Sunday. */
    firstDayOfWeek: { type: Number as PropType<CalendarWeekday>, default: 0 },
    /** The calendar offers the month and the year as two choices. */
    monthChoice: { type: Boolean, default: false },
    /** The name the date is submitted under with a form, as `YYYY-MM-DD`; a month as `YYYY-MM`. */
    name: String,
    /** The ID of the form the date is submitted with, when not the one it is in. */
    form: String,
    /** The BCP 47 locale its date and calendar follow. Default: the provider's. */
    locale: String,
    /**
     * Called when a press lands outside the calendar and the date control. Call
     * `event.preventDefault()` to keep it open.
     */
    onInteractOutside: { type: Function as PropType<(event: MouseEvent) => void> },
  },
  emits: { "update:modelValue": (_value: Date | null) => true },
  slots: Object as SlotsType<{ topSlot?: () => VNode[] }>,
  setup(props, { attrs, emit, slots }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const control = ref<HTMLElement | null>(null);
    const inputWrapper = ref<HTMLElement | null>(null);
    const trigger = ref<HTMLElement | null>(null);
    const element = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("DatePicker", props, ["modelValue"]);
    const binding = bindController(() =>
      createDatePickerController({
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
        disabled: () => props.disabled,
        readOnly: () => props.readOnly,
        label: () => props.label ?? (attrs["aria-label"] as string | undefined),
        labelledBy: () => attrs["aria-labelledby"] as string | undefined,
        describedBy: () => attrs["aria-describedby"] as string | undefined,
        placeholder: () => props.placeholder,
        clearable: () => props.clearable,
        min: () => props.min,
        max: () => props.max,
        get isDateDisabled() {
          return props.isDateDisabled;
        },
        locale: () => props.locale ?? env().locale,
        strings: () => env().strings?.datePicker,
      }),
    );
    DatePickerContext.provide({
      ...binding,
      control,
      inputWrapper,
      trigger,
      mode: () => props.mode,
      granularity: () => props.granularity,
      openEnded: () => props.openEnded,
      min: () => props.min,
      max: () => props.max,
      isDateDisabled: () => props.isDateDisabled,
      variant: () => props.variant,
      presets: () => props.presets,
      firstDayOfWeek: () => props.firstDayOfWeek,
      monthChoice: () => props.monthChoice,
      locale: () => props.locale,
      onInteractOutside: () => props.onInteractOutside,
    });
    useFormReset(
      () => formAnchor.value,
      () => binding.read().reset(),
    );
    useFocusApply(
      () => !(binding.state.value.focusPending === null),
      () => element.value,
      { call: (element) => binding.controller.applyFocus(element) },
    );
    useSync(
      () => formValueText(binding.read().getHiddenInputProps(props.name)?.attributes?.value),
      () => announceFormValue(formAnchor.value),
    );
    return () => {
      const controller = binding.read();
      return h(
        "div",
        {
          ...partProps(
            controller.getRootProps(),
            without(attrs, ["aria-label", "aria-labelledby", "aria-describedby"]),
          ),
          ref: element,
          ...diagnosed({ label: "DatePicker", visible: "DatePicker" }),
          class: ["wui-date-picker", attrs.class],
        },
        h("div", { ref: control }, [
          props.variant === "input"
            ? h("div", { ref: inputWrapper, class: "wui-date-picker__input-wrapper" }, [
                h("input", {
                  ...partProps(
                    fieldValidityProps(
                      controller.getInputProps(),
                      field?.read(),
                      formFieldInvalid(form?.read(), props.name),
                    ),
                    withListener(
                      { placeholder: controller.getPlaceholder() },
                      "onInput",
                      (event: Event) => {
                        if (event.defaultPrevented) return;
                        controller.input((event.currentTarget as HTMLInputElement).value);
                      },
                    ),
                  ),
                  class: "wui-date-picker__input",
                }),
                controller.canClear()
                  ? h(
                      "button",
                      { ...partProps(controller.getClearProps()), class: "wui-date-picker__clear" },
                      "×",
                    )
                  : null,
              ])
            : h("div", { class: "wui-date-picker__trigger-row" }, [
                h(
                  "button",
                  {
                    ...partProps(
                      fieldValidityProps(
                        controller.getTriggerProps(),
                        field?.read(),
                        formFieldInvalid(form?.read(), props.name),
                      ),
                    ),
                    ref: trigger,
                    class: "wui-date-picker__trigger",
                  },
                  [
                    !(controller.getText() === "")
                      ? controller.getText()
                      : h(
                          "span",
                          { class: "wui-date-picker__placeholder" },
                          controller.getPlaceholder(),
                        ),
                  ],
                ),
                controller.canClear()
                  ? h(
                      "button",
                      { ...partProps(controller.getClearProps()), class: "wui-date-picker__clear" },
                      "×",
                    )
                  : null,
              ]),
          props.name !== undefined
            ? h("input", {
                ...partProps(controller.getHiddenInputProps(props.name), { form: props.form }),
              })
            : null,
          h("input", {
            "data-wui-component": "date-picker",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control":
              props.variant === "input"
                ? controller.getInputProps()?.attributes?.id
                : controller.getTriggerProps()?.attributes?.id,
            type: "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            disabled: false,
            value: formValueText(controller.getHiddenInputProps(props.name)?.attributes?.value),
            ref: formAnchor,
          }),
          controller.isOpen() ? h(DatePickerContent, null, () => slots.topSlot?.()) : null,
        ]),
      );
    };
  },
});

/** The popup, which the date picker renders itself while open: its presets, then the calendar. */
export const DatePickerContent = /* @__PURE__ */ defineComponent({
  name: "WuiDatePickerContent",
  inheritAttrs: false,
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(_props, { attrs, slots }) {
    const root = DatePickerContext.use("DatePickerContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value, root.control.value],
      root.controller,
      () => root.read().isOpen(),
      () => root.onInteractOutside(),
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => content.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.variant() === "input" ? root.inputWrapper.value : root.trigger.value,
          offset: 4,
          onDismiss: () => root.read().close(),
        }),
    );
    return () => {
      const controller = root.read();
      return h(
        "div",
        {
          ...partProps(controller.getContentProps(), attrs),
          ref: content,
          ...diagnosed({ overlay: ["DatePicker"] }),
          class: ["wui-date-picker__dropdown", attrs.class],
        },
        [
          slots.default?.(),
          !((root.presets() ?? []).length === 0)
            ? h(
                "div",
                { ...partProps(controller.getPresetsProps()), class: "wui-date-picker__presets" },
                (root.presets() ?? []).map((preset) =>
                  h(Fragment, { key: preset?.label }, [
                    h(
                      "button",
                      {
                        ...partProps(controller.getPresetProps(preset?.value)),
                        class: "wui-date-picker__preset",
                      },
                      preset?.label,
                    ),
                  ]),
                ),
              )
            : null,
          h(Calendar, {
            modelValue: controller.getValue(),
            range: controller.getRange(),
            mode: root.mode(),
            granularity: root.granularity(),
            openEnded: root.openEnded(),
            locale: root.locale(),
            autoFocus: !(root.variant() === "input"),
            min: root.min(),
            max: root.max(),
            isDateDisabled: root.isDateDisabled(),
            firstDayOfWeek: root.firstDayOfWeek(),
            monthChoice: root.monthChoice(),
            "onUpdate:modelValue": controller.choose,
            onRangeChange: controller.chooseRange,
          }),
          !(controller.getOpenDay() === null)
            ? h("div", { class: "wui-date-picker__presets" }, [
                h(
                  "button",
                  {
                    ...partProps(controller.getOpenEndProps("start")),
                    class: "wui-date-picker__preset",
                  },
                  controller.getOpenEndLabel("start"),
                ),
                h(
                  "button",
                  {
                    ...partProps(controller.getOpenEndProps("end")),
                    class: "wui-date-picker__preset",
                  },
                  controller.getOpenEndLabel("end"),
                ),
              ])
            : null,
        ],
      );
    };
  },
});
