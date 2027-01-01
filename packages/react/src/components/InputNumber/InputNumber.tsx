// Generated from packages/core/src/blueprint/components/input-number.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 55b6e94649dd18d2
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type InputNumberController,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type InputEvent as ReactInputEvent,
  type ReactNode,
  useContext,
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
import { useInputNumber } from "../../headless/components/InputNumber/use-input-number";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What InputNumber gives its parts: a new object each render, so that each reads the controller afresh. */
const InputNumberContext = /* @__PURE__ */ createContext<{
  readonly controller: InputNumberController;
} | null>(null);

export interface InputNumberProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultValue"
    | "disabled"
    | "form"
    | "formatOptions"
    | "formatValueText"
    | "locale"
    | "max"
    | "min"
    | "name"
    | "onValueChange"
    | "prefix"
    | "required"
    | "step"
    | "suffix"
    | "value"
  > {
  /** No bound below while it gives none. */
  min?: number;
  /** No bound above while it gives none. */
  max?: number;
  /** How far the arrow keys and the triggers move the number. */
  step?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: number;
  /** The number at first, when the control holds it itself. */
  defaultValue?: number;
  disabled?: boolean;
  /** How the number is formatted: `Intl.NumberFormat`'s options. None shows the plain number. */
  formatOptions?: Intl.NumberFormatOptions;
  /** The words for a number, for `aria-valuetext`; none uses the formatted number, if formatted. */
  formatValueText?: (value: number) => string;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** The locale it writes numbers in (BCP 47). Default: its provider's. */
  locale?: string;
  /** Called with the number an interaction asks for, kept within bounds. */
  onValueChange?: (value: number) => void;
  /** The content of its `prefix` slot. */
  prefix?: ReactNode;
  /** The content of its `suffix` slot. */
  suffix?: ReactNode;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const InputNumber = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, InputNumberProps>(function InputNumber(
    {
      min,
      max,
      step = 1,
      value,
      defaultValue = 0,
      disabled = false,
      formatOptions,
      formatValueText,
      name,
      required = false,
      form,
      locale,
      onValueChange,
      prefix,
      suffix,
      "aria-label": attrAriaLabel,
      "aria-labelledby": attrAriaLabelledby,
      "aria-describedby": attrAriaDescribedby,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const weiui = useProvided();
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const inputRef = useRef<HTMLInputElement>(null);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useInputNumber({
      id: rest.id,
      min,
      max,
      step,
      value,
      defaultValue,
      onValueChange,
      disabled,
      formatOptions,
      formatValueText,
      label: attrAriaLabel ?? (field ? null : undefined),
      labelledBy: attrAriaLabelledby,
      describedBy: attrAriaDescribedby,
      inputId: field?.getIds()?.control,
      locale: locale ?? weiui.locale,
    });
    useFormReset(inputRef, () => controller.reset());
    const effect0 = controller.getValue() === undefined ? undefined : `${controller.getValue()}`;
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    const labelRef = useControlLabelRef<HTMLDivElement>("InputNumber", ref);
    return (
      <InputNumberContext.Provider value={{ controller }}>
        <div
          ref={labelRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-input-number", className)}
        >
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getDecrementTriggerProps())}
            className="wui-input-number__btn"
          >
            {"−"}
          </button>
          {prefix != null ? <span className="wui-input-number__affix">{prefix}</span> : null}
          <input
            ref={inputRef}
            {...domProps<ComponentPropsWithoutRef<"input">>(
              fieldValidityProps(
                controller.getInputProps(),
                field,
                formFieldInvalid(formContext, name),
              ),
              {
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
            className="wui-input-number__input"
          />
          {suffix != null ? <span className="wui-input-number__affix">{suffix}</span> : null}
          <button
            {...domProps<ComponentPropsWithoutRef<"button">>(controller.getIncrementTriggerProps())}
            className="wui-input-number__btn"
          >
            {"+"}
          </button>
          {name != null ? (
            <input
              data-wui-component="input-number"
              data-part="hiddenInput"
              type="hidden"
              name={name}
              form={form}
              value={controller.getValue() === undefined ? undefined : `${controller.getValue()}`}
              disabled={disabled}
              onChange={keepTyped}
            />
          ) : null}
          <input
            ref={formAnchorRef}
            data-wui-component="input-number"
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
            value={controller.getValue() === undefined ? undefined : `${controller.getValue()}`}
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </InputNumberContext.Provider>
    );
  }),
  { displayName: "InputNumber" },
);
