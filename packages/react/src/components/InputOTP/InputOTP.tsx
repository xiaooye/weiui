"use client";
import { Fragment, forwardRef } from "react";
import { useInputOTP } from "../../headless/components/InputOTP/use-input-otp";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export type InputOTPPattern = "numeric" | "alphanumeric" | RegExp;

export interface InputOTPProps {
  /** Number of character slots. @default 6 */
  length?: number;
  /** Controlled value. Pair with onChange. */
  value?: string;
  /** Initial value for uncontrolled mode. */
  defaultValue?: string;
  /** Called when the value changes. */
  onChange?: (value: string) => void;
  /** Fires when all `length` slots are filled. Receives the complete value. */
  onComplete?: (value: string) => void;
  /** Restrict input to numeric, alphanumeric, or a custom RegExp per character. */
  pattern?: InputOTPPattern;
  /** Split slots into visual groups separated by a dash, e.g. `[3, 3]` → `123-456`. */
  groups?: number[];
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
}

/** What a field with a `value` needs beside it: the typing itself is handled on the input event. */
function keepTyped() {}

const slotIndexes = (length: number) => Array.from({ length }, (_, index) => index);

export const InputOTP = forwardRef<HTMLDivElement, InputOTPProps>(
  (
    {
      length = 6,
      value: controlled,
      defaultValue = "",
      onChange,
      onComplete,
      pattern,
      groups,
      disabled,
      className,
    },
    ref,
  ) => {
    const otp = useInputOTP({
      length,
      defaultValue,
      value: controlled,
      pattern,
      groups,
      disabled,
      onChange,
      onComplete,
    });

    return (
      <div
        ref={ref}
        {...domProps(otp.getRootProps(), { className: cn("wui-input-otp", className) })}
      >
        {/* A slot is its position: the slots never reorder, so the position is its key. */}
        {slotIndexes(otp.getLength()).map((i) => (
          <Fragment key={i}>
            <input
              {...domProps(otp.getSlotProps(i), {
                className: "wui-input-otp__slot",
                // React asks a field that is given a value for an `onChange`; Core takes the
                // typing from the input event.
                onChange: keepTyped,
              })}
            />
            {otp.hasSeparatorAfter(i) && (
              <span
                {...domProps(otp.getSeparatorProps(), { className: "wui-input-otp__separator" })}
              >
                -
              </span>
            )}
          </Fragment>
        ))}
      </div>
    );
  },
);
InputOTP.displayName = "InputOTP";
