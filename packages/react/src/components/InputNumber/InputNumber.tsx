"use client";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { useInputNumber } from "../../headless/components/InputNumber/use-input-number";
import { useControlLabelRef, useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface InputNumberProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "prefix"> {
  /** Minimum value. @default -Infinity */
  min?: number;
  /** Maximum value. @default Infinity */
  max?: number;
  /** Step increment for +/- buttons and arrow keys. @default 1 */
  step?: number;
  /** Controlled value. Pair with onValueChange. */
  value?: number;
  /** Initial value for uncontrolled mode. @default 0 */
  defaultValue?: number;
  /** Called when the value changes. */
  onValueChange?: (value: number) => void;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Intl.NumberFormat options applied when formatting the displayed value. */
  formatOptions?: Intl.NumberFormatOptions;
  /** BCP 47 locale used by Intl.NumberFormat for display. */
  locale?: string;
  /** Text/node rendered inline before the number input. */
  prefix?: ReactNode;
  /** Text/node rendered inline after the number input. */
  suffix?: ReactNode;
  /**
   * Returns a human-readable string used for `aria-valuetext`. Overrides the
   * formatter-derived default so SRs can announce "5 dollars" instead of "5".
   */
  formatValueText?: (value: number) => string;
}

export const InputNumber = forwardRef<HTMLDivElement, InputNumberProps>(
  (
    {
      min = -Infinity,
      max = Infinity,
      step = 1,
      value,
      defaultValue = 0,
      onValueChange,
      disabled,
      formatOptions,
      locale = "en-US",
      prefix,
      suffix,
      formatValueText,
      className,
      ...props
    },
    ref,
  ) => {
    useOwnerHeldDiagnostics("InputNumber", { value, onValueChange, disabled }, [
      ["value", "onValueChange"],
    ]);
    const controller = useInputNumber({
      diagnostics: false,
      id: props.id,
      min,
      max,
      step,
      value,
      defaultValue,
      onValueChange,
      disabled,
      formatOptions,
      locale,
      formatValueText,
    });

    const inputRef = useControlLabelRef<HTMLInputElement>("InputNumber");
    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps(), props)}
        className={cn("wui-input-number", className)}
      >
        <button
          {...domProps(controller.getDecrementTriggerProps())}
          className="wui-input-number__btn"
        >
          −
        </button>
        {prefix && <span className="wui-input-number__affix">{prefix}</span>}
        <input
          ref={inputRef}
          {...domProps(controller.getInputProps())}
          className="wui-input-number__input"
          // React names the event of each keystroke `onChange`; Core keeps what was typed.
          onChange={(event) => controller.input(event.currentTarget.value)}
        />
        {suffix && <span className="wui-input-number__affix">{suffix}</span>}
        <button
          {...domProps(controller.getIncrementTriggerProps())}
          className="wui-input-number__btn"
        >
          +
        </button>
      </div>
    );
  },
);
InputNumber.displayName = "InputNumber";
