// Generated from packages/core/src/blueprint/components/date-picker.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 9f602c645349d5c6
"use client";
import {
  announceFormValue,
  type CalendarGranularity,
  type CalendarMode,
  type CalendarRange,
  type CalendarWeekday,
  type DatePickerController,
  type DatePickerPreset,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useDatePicker } from "../../headless/components/DatePicker/use-date-picker";
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useControlLabelRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { OverlayContext, useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { useFocusApply, useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";
import { Calendar } from "../Calendar/Calendar";

/** What DatePicker gives its parts: a new object each render, so that each reads the controller afresh. */
const DatePickerContext = /* @__PURE__ */ createContext<{
  readonly controller: DatePickerController;
  readonly control: RefObject<HTMLDivElement | null>;
  readonly inputWrapper: RefObject<HTMLDivElement | null>;
  readonly trigger: RefObject<HTMLButtonElement | null>;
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
} | null>(null);

export interface DatePickerProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "clearable"
    | "defaultValue"
    | "disabled"
    | "firstDayOfWeek"
    | "form"
    | "granularity"
    | "isDateDisabled"
    | "label"
    | "locale"
    | "max"
    | "min"
    | "mode"
    | "monthChoice"
    | "name"
    | "onInteractOutside"
    | "onRangeChange"
    | "onValueChange"
    | "openEnded"
    | "placeholder"
    | "presets"
    | "range"
    | "readOnly"
    | "topSlot"
    | "value"
    | "variant"
  > {
  mode?: CalendarMode;
  granularity?: CalendarGranularity;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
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
  /** Called with the date a choice asks for; `null` when it is cleared. */
  onValueChange?: (value: Date | null) => void;
  /** The content of its `topSlot` slot. */
  topSlot?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const DatePicker = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, DatePickerProps>(function DatePicker(
    {
      mode = "single",
      granularity = "day",
      value,
      defaultValue,
      range,
      onRangeChange,
      openEnded = false,
      disabled = false,
      readOnly = false,
      placeholder,
      clearable = false,
      min,
      max,
      isDateDisabled,
      variant = "trigger",
      label,
      presets,
      firstDayOfWeek = 0,
      monthChoice = false,
      name,
      form,
      locale,
      onInteractOutside,
      onValueChange,
      topSlot,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const weiui = useProvided();
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const controlRef = useRef<HTMLDivElement>(null);
    const inputWrapperRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const elementRef = useRef<HTMLDivElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useDatePicker({
      id: rest.id,
      mode,
      granularity,
      value,
      defaultValue,
      onValueChange,
      range,
      onRangeChange,
      openEnded,
      disabled,
      readOnly,
      label: label ?? attrAriaLabel,
      labelledBy: attrAriaLabelledby,
      describedBy: attrAriaDescribedby,
      placeholder,
      clearable,
      min,
      max,
      isDateDisabled,
      locale: locale ?? weiui.locale,
    });
    useFormReset(formAnchorRef, () => controller.reset());
    useFocusApply(!(controller.getState().focusPending === null), () =>
      controller.applyFocus(elementRef.current),
    );
    const effect0 = formValueText(controller.getHiddenInputProps(name)?.attributes?.value);
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const labelRef = useControlLabelRef<HTMLDivElement>("DatePicker", setRef);
    return (
      <DatePickerContext.Provider
        value={{
          controller,
          control: controlRef,
          inputWrapper: inputWrapperRef,
          trigger: triggerRef,
          mode: mode,
          granularity: granularity,
          openEnded: openEnded,
          min: min,
          max: max,
          isDateDisabled: isDateDisabled,
          variant: variant,
          presets: presets,
          firstDayOfWeek: firstDayOfWeek,
          monthChoice: monthChoice,
          locale: locale,
          onInteractOutside: onInteractOutside,
        }}
      >
        <div
          ref={labelRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-date-picker", className)}
        >
          <div ref={controlRef}>
            {variant === "input" ? (
              <div ref={inputWrapperRef} className="wui-date-picker__input-wrapper">
                <input
                  {...domProps<ComponentPropsWithoutRef<"input">>(
                    fieldValidityProps(
                      controller.getInputProps(),
                      field,
                      formFieldInvalid(formContext, name),
                    ),
                    {
                      placeholder: controller.getPlaceholder(),
                      onInput: (event: ReactInputEvent<HTMLInputElement>) => {
                        controller.input(
                          (
                            event.currentTarget as
                              | HTMLInputElement
                              | HTMLTextAreaElement
                              | HTMLSelectElement
                          ).value,
                        );
                      },
                    },
                  )}
                  className="wui-date-picker__input"
                />
                {controller.canClear() ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(controller.getClearProps())}
                    className="wui-date-picker__clear"
                  >
                    {"×"}
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="wui-date-picker__trigger-row">
                <button
                  ref={triggerRef}
                  {...domProps<ComponentPropsWithoutRef<"button">>(
                    fieldValidityProps(
                      controller.getTriggerProps(),
                      field,
                      formFieldInvalid(formContext, name),
                    ),
                  )}
                  className="wui-date-picker__trigger"
                >
                  {!(controller.getText() === "") ? (
                    controller.getText()
                  ) : (
                    <span className="wui-date-picker__placeholder">
                      {controller.getPlaceholder()}
                    </span>
                  )}
                </button>
                {controller.canClear() ? (
                  <button
                    {...domProps<ComponentPropsWithoutRef<"button">>(controller.getClearProps())}
                    className="wui-date-picker__clear"
                  >
                    {"×"}
                  </button>
                ) : null}
              </div>
            )}
            {name != null ? (
              <input
                {...domProps<ComponentPropsWithoutRef<"input">>(
                  controller.getHiddenInputProps(name),
                  { form },
                )}
              />
            ) : null}
            <input
              ref={formAnchorRef}
              data-wui-component="date-picker"
              data-part="hiddenInput"
              data-wui-name={name}
              data-wui-control={
                variant === "input"
                  ? controller.getInputProps()?.attributes?.id
                  : controller.getTriggerProps()?.attributes?.id
              }
              type="hidden"
              form={form}
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
              disabled={false}
              value={formValueText(controller.getHiddenInputProps(name)?.attributes?.value)}
              onChange={keepTyped}
            />
            {controller.isOpen() ? <DatePickerContent>{topSlot}</DatePickerContent> : null}
          </div>
        </div>
      </DatePickerContext.Provider>
    );
  }),
  { displayName: "DatePicker" },
);

/** The popup, which the date picker renders itself while open: its presets, then the calendar. */
export interface DatePickerContentProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** The popup, which the date picker renders itself while open: its presets, then the calendar. */
  children?: ReactNode;
}

/** The popup, which the date picker renders itself while open: its presets, then the calendar. */
export const DatePickerContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, DatePickerContentProps>(function DatePickerContent(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(DatePickerContext), "DatePicker", "DatePickerContent");
    const controller = root.controller;
    const contentRef = useRef<HTMLDivElement>(null);
    const inputWrapperRef = root.inputWrapper;
    const triggerRef = root.trigger;
    const controlRef = root.control;
    const overlay = useOutsidePress(
      [contentRef, controlRef],
      controller,
      controller.isOpen(),
      root.onInteractOutside,
      "release",
    );
    useOverlayLayer(contentRef, controller.isOpen(), {
      anchor: root.variant === "input" ? inputWrapperRef : triggerRef,
      measure: true,
      offset: 4,
      onDismiss: () => controller.close(),
    });
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("DatePicker", undefined, setRef);
    const content = <OverlayContext.Provider value={overlay}>{children}</OverlayContext.Provider>;
    return (
      <div
        ref={overlayNameRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(), rest)}
        className={cn("wui-date-picker__dropdown", className)}
      >
        {content}
        {!((root.presets ?? []).length === 0) ? (
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getPresetsProps())}
            className="wui-date-picker__presets"
          >
            {(root.presets ?? []).map((preset) => (
              <Fragment key={preset.label}>
                <button
                  {...domProps<ComponentPropsWithoutRef<"button">>(
                    controller.getPresetProps(preset.value),
                  )}
                  className="wui-date-picker__preset"
                >
                  {preset.label}
                </button>
              </Fragment>
            ))}
          </div>
        ) : null}
        <Calendar
          value={controller.getValue()}
          range={controller.getRange()}
          mode={root.mode}
          granularity={root.granularity}
          openEnded={root.openEnded}
          locale={root.locale}
          autoFocus={!(root.variant === "input")}
          min={root.min}
          max={root.max}
          isDateDisabled={root.isDateDisabled}
          firstDayOfWeek={root.firstDayOfWeek}
          monthChoice={root.monthChoice}
          onValueChange={controller.choose}
          onRangeChange={controller.chooseRange}
        />
        {!(controller.getOpenDay() === null) ? (
          <div className="wui-date-picker__presets">
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getOpenEndProps("start"))}
              className="wui-date-picker__preset"
            >
              {controller.getOpenEndLabel("start")}
            </button>
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getOpenEndProps("end"))}
              className="wui-date-picker__preset"
            >
              {controller.getOpenEndLabel("end")}
            </button>
          </div>
        ) : null}
      </div>
    );
  }),
  { displayName: "DatePickerContent" },
);
