// Generated from packages/core/src/blueprint/components/time-picker.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 58e6a7d6033ae935
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type TimePickerController,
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
import {
  FieldControllerContext,
  FieldContext as SharedFieldContext,
} from "../../headless/components/Field/field-context";
import {
  FormValidationContext,
  useFormValidationState,
} from "../../headless/components/Form/form-context";
import { useTimePicker } from "../../headless/components/TimePicker/use-time-picker";
import { useControlLabelRef, useOverlayNameRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { useFocusApply, useFollowing } from "../../headless/hooks/use-page";
import { requireRoot } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What TimePicker gives its parts: a new object each render, so that each reads the controller afresh. */
const TimePickerContext = /* @__PURE__ */ createContext<{
  readonly controller: TimePickerController;
  readonly control: RefObject<HTMLDivElement | null>;
} | null>(null);

/** A time of day, typed into a field or chosen from a list of hours and one of minutes. */
export interface TimePickerProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "clearable"
    | "defaultValue"
    | "disabled"
    | "form"
    | "label"
    | "locale"
    | "max"
    | "min"
    | "name"
    | "onValueChange"
    | "placeholder"
    | "readOnly"
    | "required"
    | "step"
    | "value"
  > {
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string | null;
  /** The chosen time at first (`HH:mm`, 24 hours), when the picker holds it itself. */
  defaultValue?: string | null;
  /** The earliest time that can be chosen, `HH:mm`. Later than `max`, the span goes over midnight. */
  min?: string;
  /** The latest time that can be chosen, `HH:mm`. */
  max?: string;
  step?: number;
  /** Offers a button that clears the time. */
  clearable?: boolean;
  disabled?: boolean;
  /** The time can be read and submitted, not changed. */
  readOnly?: boolean;
  /** What the field reads with no time. */
  placeholder?: string;
  /** Names the field. Without it, the `aria-label` written on the picker. */
  label?: string;
  /** The form is invalid while no time is chosen. */
  required?: boolean;
  /** The name the time is submitted under with a form, as `HH:mm`. */
  name?: string;
  /** The ID of the form the time is submitted with, when not the one it is in. */
  form?: string;
  /** The BCP 47 locale it writes a time in, with 12 hours or 24. Default: the provider's. */
  locale?: string;
  /** Called with the time a choice asks for, as `HH:mm`; `null` when it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** A time of day, typed into a field or chosen from a list of hours and one of minutes. */
export const TimePicker = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TimePickerProps>(function TimePicker(
    {
      value,
      defaultValue,
      min,
      max,
      step = 5,
      clearable = false,
      disabled = false,
      readOnly = false,
      placeholder,
      label,
      required = false,
      name,
      form,
      locale,
      onValueChange,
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
    const elementRef = useRef<HTMLDivElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useTimePicker({
      id: rest.id,
      value,
      defaultValue,
      onValueChange,
      min,
      max,
      step,
      clearable,
      disabled,
      readOnly,
      label: label ?? attrAriaLabel,
      labelledBy: attrAriaLabelledby,
      describedBy: attrAriaDescribedby,
      placeholder,
      locale: locale ?? weiui.locale,
    });
    useFormReset(formAnchorRef, () => controller.reset());
    useFocusApply(!(controller.getState().focusPending === null), () =>
      controller.applyFocus(elementRef.current),
    );
    const effect0 = controller.getValue() ?? "";
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    const labelRef = useControlLabelRef<HTMLDivElement>("TimePicker", setRef);
    return (
      <TimePickerContext.Provider value={{ controller, control: controlRef }}>
        <div
          ref={labelRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-time-picker", className)}
        >
          <div ref={controlRef} className="wui-time-picker__control">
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
              className="wui-time-picker__input"
            />
            {controller.canClear() ? (
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getClearProps())}
                className="wui-time-picker__button"
              >
                {
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                }
              </button>
            ) : null}
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getTriggerProps())}
              className="wui-time-picker__button"
            >
              {"▾"}
            </button>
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
              data-wui-component="time-picker"
              data-part="hiddenInput"
              data-wui-name={name}
              data-wui-control={controller.getInputProps()?.attributes?.id}
              data-required={required ? "" : undefined}
              type={required ? "text" : "hidden"}
              form={form}
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
              required={required}
              disabled={disabled}
              value={controller.getValue() ?? ""}
              onChange={keepTyped}
              className={cn(required && "wui-sr-only") || undefined}
            />
            {controller.isOpen() ? <TimePickerContent /> : null}
          </div>
        </div>
      </TimePickerContext.Provider>
    );
  }),
  { displayName: "TimePicker" },
);

/** The popup, which the time picker renders itself while open: its two lists. */
export interface TimePickerContentProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** The popup, which the time picker renders itself while open: its two lists. */
export const TimePickerContent = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, TimePickerContentProps>(function TimePickerContent(
    { children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(useContext(TimePickerContext), "TimePicker", "TimePickerContent");
    const controller = root.controller;
    const contentRef = useRef<HTMLDivElement>(null);
    const controlRef = root.control;
    useOutsidePress(
      [contentRef, controlRef],
      controller,
      controller.isOpen(),
      undefined,
      "release",
    );
    useOverlayLayer(contentRef, controller.isOpen(), {
      anchor: controlRef,
      measure: true,
      offset: 4,
      onDismiss: () => controller.close(),
    });
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, contentRef), [ref]);
    const overlayNameRef = useOverlayNameRef<HTMLDivElement>("TimePicker", undefined, setRef);
    return (
      <div
        ref={overlayNameRef}
        {...domProps<ComponentPropsWithoutRef<"div">>(controller.getContentProps(), rest)}
        className={cn("wui-time-picker__content", className)}
      >
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps("hour"))}
          className="wui-time-picker__list"
        >
          {controller.getChoices("hour").map((choice) => (
            <Fragment key={choice.value}>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getOptionProps(choice))}
                className="wui-time-picker__option"
              >
                {choice.label}
              </button>
            </Fragment>
          ))}
        </div>
        <div
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getListProps("minute"))}
          className="wui-time-picker__list"
        >
          {controller.getChoices("minute").map((choice) => (
            <Fragment key={choice.value}>
              <button
                {...domProps<ComponentPropsWithoutRef<"button">>(controller.getOptionProps(choice))}
                className="wui-time-picker__option"
              >
                {choice.label}
              </button>
            </Fragment>
          ))}
        </div>
      </div>
    );
  }),
  { displayName: "TimePickerContent" },
);
