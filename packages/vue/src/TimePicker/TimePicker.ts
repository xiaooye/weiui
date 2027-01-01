// Generated from packages/core/src/blueprint/components/time-picker.ts by packages/vue/scripts/generate.ts: change the blueprint, not this file.
// @generated c4951c2f98ff738d
import {
  announceFormValue,
  createTimePickerController,
  fieldValidityProps,
  formFieldInvalid,
  showOverlay,
  type TimePickerController,
} from "@weiui/core";
import { defineComponent, Fragment, h, type PropType, type Ref, ref, useId } from "vue";
import { useConfig } from "../binding/config";
import { createContext } from "../binding/context";
import { diagnosed, ownerHeld } from "../binding/diagnostics";
import { glyph } from "../binding/glyphs";
import {
  useFocusApply,
  useFormReset,
  useOutsidePress,
  useOverlayLayer,
  useSync,
} from "../binding/page";
import { partProps, withListener, without } from "../binding/part-props";
import { type BindingOf, bindController } from "../binding/use-core-controller";
import { FieldContext } from "../Field/Field";
import { FormContext } from "../Form/Form";

export const TimePickerContext = /* @__PURE__ */ createContext<
  BindingOf<TimePickerController> & { readonly control: Ref<HTMLElement | null> }
>("TimePicker");

/** A time of day, typed into a field or chosen from a list of hours and one of minutes. */
export const TimePicker = /* @__PURE__ */ defineComponent({
  name: "WuiTimePicker",
  inheritAttrs: false,
  props: {
    /** The ID its parts' IDs are derived from. Generated when absent. */
    id: String,
    /**
     * The owner's value, while it holds one: shown as given, and changes are only reported.
     * `v-model`.
     */
    modelValue: { type: [Object, String] as PropType<string | null> },
    /** The chosen time at first (`HH:mm`, 24 hours), when the picker holds it itself. */
    defaultValue: { type: [Object, String] as PropType<string | null> },
    /**
     * The earliest time that can be chosen, `HH:mm`. Later than `max`, the span goes over
     * midnight.
     */
    min: String,
    /** The latest time that can be chosen, `HH:mm`. */
    max: String,
    step: { type: Number, default: 5 },
    /** Offers a button that clears the time. */
    clearable: { type: Boolean, default: false },
    disabled: Boolean,
    /** The time can be read and submitted, not changed. */
    readOnly: Boolean,
    /** What the field reads with no time. */
    placeholder: String,
    /** Names the field. Without it, the `aria-label` written on the picker. */
    label: String,
    /** The form is invalid while no time is chosen. */
    required: Boolean,
    /** The name the time is submitted under with a form, as `HH:mm`. */
    name: String,
    /** The ID of the form the time is submitted with, when not the one it is in. */
    form: String,
    /** The BCP 47 locale it writes a time in, with 12 hours or 24. Default: the provider's. */
    locale: String,
  },
  emits: { "update:modelValue": (_value: string | null) => true },
  setup(props, { attrs, emit }) {
    const env = useConfig();
    const generatedId = useId();
    const field = FieldContext.optional();
    const form = FormContext.optional();
    const control = ref<HTMLElement | null>(null);
    const element = ref<HTMLElement | null>(null);
    const formAnchor = ref<HTMLElement | null>(null);
    ownerHeld("TimePicker", props, ["modelValue"]);
    const binding = bindController(() =>
      createTimePickerController({
        id: props.id ?? generatedId,
        value: () => props.modelValue,
        defaultValue: props.defaultValue,
        onValueChange: (value) => emit("update:modelValue", value),
        min: () => props.min,
        max: () => props.max,
        step: () => props.step,
        clearable: () => props.clearable,
        disabled: () => props.disabled,
        readOnly: () => props.readOnly,
        label: () => props.label ?? (attrs["aria-label"] as string | undefined),
        labelledBy: () => attrs["aria-labelledby"] as string | undefined,
        describedBy: () => attrs["aria-describedby"] as string | undefined,
        placeholder: () => props.placeholder,
        locale: () => props.locale ?? env().locale,
        strings: () => env().strings?.timePicker,
      }),
    );
    TimePickerContext.provide({ ...binding, control });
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
      () => binding.read().getValue() ?? "",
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
          ...diagnosed({ label: "TimePicker", visible: "TimePicker" }),
          class: ["wui-time-picker", attrs.class],
        },
        h("div", { ref: control, class: "wui-time-picker__control" }, [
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
            class: "wui-time-picker__input",
          }),
          controller.canClear()
            ? h(
                "button",
                { ...partProps(controller.getClearProps()), class: "wui-time-picker__button" },
                glyph("close"),
              )
            : null,
          h(
            "button",
            { ...partProps(controller.getTriggerProps()), class: "wui-time-picker__button" },
            glyph("chevron-down"),
          ),
          props.name !== undefined
            ? h("input", {
                ...partProps(controller.getHiddenInputProps(props.name), { form: props.form }),
              })
            : null,
          h("input", {
            "data-wui-component": "time-picker",
            "data-part": "hiddenInput",
            "data-wui-name": props.name,
            "data-wui-control": controller.getInputProps()?.attributes?.id,
            "data-required": props.required ? "" : undefined,
            type: props.required ? "text" : "hidden",
            form: props.form,
            tabindex: "-1",
            "aria-hidden": "true",
            autocomplete: "off",
            required: props.required,
            disabled: props.disabled,
            value: controller.getValue() ?? "",
            ref: formAnchor,
            class: [props.required && "wui-sr-only"],
          }),
          controller.isOpen() ? h(TimePickerContent, null) : null,
        ]),
      );
    };
  },
});

/** The popup, which the time picker renders itself while open: its two lists. */
export const TimePickerContent = /* @__PURE__ */ defineComponent({
  name: "WuiTimePickerContent",
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const root = TimePickerContext.use("TimePickerContent");
    const content = ref<HTMLElement | null>(null);
    useOutsidePress(
      () => [content.value, root.control.value],
      root.controller,
      () => root.read().isOpen(),
    );
    useOverlayLayer(
      () => root.read().isOpen(),
      () => content.value,
      (element: HTMLElement) =>
        showOverlay(element, {
          anchor: root.control.value,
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
          ...diagnosed({ overlay: ["TimePicker"] }),
          class: ["wui-time-picker__content", attrs.class],
        },
        [
          h(
            "div",
            { ...partProps(controller.getListProps("hour")), class: "wui-time-picker__list" },
            controller.getChoices("hour").map((choice) =>
              h(Fragment, { key: choice?.value }, [
                h(
                  "button",
                  {
                    ...partProps(controller.getOptionProps(choice)),
                    class: "wui-time-picker__option",
                  },
                  choice?.label,
                ),
              ]),
            ),
          ),
          h(
            "div",
            { ...partProps(controller.getListProps("minute")), class: "wui-time-picker__list" },
            controller.getChoices("minute").map((choice) =>
              h(Fragment, { key: choice?.value }, [
                h(
                  "button",
                  {
                    ...partProps(controller.getOptionProps(choice)),
                    class: "wui-time-picker__option",
                  },
                  choice?.label,
                ),
              ]),
            ),
          ),
        ],
      );
    };
  },
});
