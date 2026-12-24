// Generated from packages/core/src/blueprint/components/input-otp.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated b23df74a0f9472bd
"use client";
import {
  announceFormValue,
  fieldValidityProps,
  formFieldInvalid,
  type InputOTPController,
  type OtpPattern,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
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
import { useInputOTP } from "../../headless/components/InputOTP/use-input-otp";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { useFollowing } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { cn } from "../../utils/cn";

/** What InputOTP gives its parts: a new object each render, so that each reads the controller afresh. */
const InputOTPContext = /* @__PURE__ */ createContext<{
  readonly controller: InputOTPController;
} | null>(null);

export interface InputOTPProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "children"
    | "defaultValue"
    | "disabled"
    | "form"
    | "groups"
    | "length"
    | "name"
    | "onComplete"
    | "onValueChange"
    | "pattern"
    | "required"
    | "value"
  > {
  /** How many slots there are. */
  length?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  pattern?: OtpPattern;
  /** Sizes of the visual groups the slots fall into, as `[3, 3]`. */
  groups?: readonly number[];
  disabled?: boolean;
  /** Called with the whole value when an entry fills every slot. */
  onComplete?: (value: string) => void;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /**
   * Called with the new value whenever an entry changes it: the characters of the filled slots, in
   * order. An owner that holds the value holds it so, without the empty slots: a slot cleared
   * between two filled ones closes up when the owner gives the value back.
   */
  onValueChange?: (value: string) => void;
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const InputOTP = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, InputOTPProps>(function InputOTP(
    {
      length = 6,
      value,
      defaultValue,
      pattern,
      groups,
      disabled = false,
      onComplete,
      name,
      required = false,
      form,
      onValueChange,
      "aria-label": attrAriaLabel,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const field = useContext(FieldControllerContext);
    useContext(SharedFieldContext);
    const formContext = useContext(FormValidationContext);
    useFormValidationState(formContext);
    const formAnchorRef = useRef<HTMLInputElement>(null);
    const controller = useInputOTP({
      id: rest.id,
      length,
      value,
      defaultValue,
      onValueChange,
      pattern,
      groups,
      disabled,
      onComplete,
      label: attrAriaLabel,
      field,
    });
    useFormReset(formAnchorRef, () => controller.reset());
    const effect0 =
      controller.getValue()?.length < controller.getLength() ? "" : controller.getValue();
    useFollowing(effect0, () => announceFormValue(formAnchorRef.current));
    return (
      <InputOTPContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-input-otp", className)}
        >
          {Array.from({ length: controller.getLength() }, (_, at) => at + 1).map((position) => (
            <Fragment key={position}>
              <input
                {...domProps<ComponentPropsWithoutRef<"input">>(
                  fieldValidityProps(
                    controller.getSlotProps(position - 1),
                    field,
                    formFieldInvalid(formContext, name),
                  ),
                )}
                className="wui-input-otp__slot"
              />
              {controller.hasSeparatorAfter(position - 1) ? (
                <span
                  {...domProps<ComponentPropsWithoutRef<"span">>(controller.getSeparatorProps())}
                  className="wui-input-otp__separator"
                >
                  {"-"}
                </span>
              ) : null}
            </Fragment>
          ))}
          {name != null ? (
            <input
              data-wui-component="input-otp"
              data-part="hiddenInput"
              type="hidden"
              name={name}
              form={form}
              value={
                controller.getValue()?.length < controller.getLength() ? "" : controller.getValue()
              }
              disabled={disabled}
              onChange={keepTyped}
            />
          ) : null}
          <input
            ref={formAnchorRef}
            data-wui-component="input-otp"
            data-part="hiddenInput"
            data-wui-name={name}
            data-wui-control={controller.getRootProps()?.attributes?.id}
            data-required={required ? "" : undefined}
            type={required ? "text" : "hidden"}
            form={form}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            required={required}
            disabled={disabled}
            value={
              controller.getValue()?.length < controller.getLength() ? "" : controller.getValue()
            }
            onChange={keepTyped}
            className={cn(required && "wui-sr-only") || undefined}
          />
        </div>
      </InputOTPContext.Provider>
    );
  }),
  { displayName: "InputOTP" },
);
