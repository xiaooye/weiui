"use client";
import { forwardRef, type ReactNode, useCallback, useMemo, useRef } from "react";
import { useInput } from "../../headless/components/Input/use-input";
import { useControlLabelRef } from "../../headless/hooks/use-diagnostics";
import { useFormReset } from "../../headless/hooks/use-form-reset";
import { domProps } from "../../headless/utils/dom-props";
import { keepTyped } from "../../headless/utils/keep-typed";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";
import { useFieldController } from "../Field/Field";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  /** Marks the input as invalid. Falls back to the parent `<Field>` error state when omitted. */
  invalid?: boolean;
  /** Visual size. Controls height, padding, and font size. */
  size?: "sm" | "md" | "lg";
  /** Content rendered inside the input wrapper, before the input (prefix, icon, unit). */
  startAddon?: ReactNode;
  /** Content rendered inside the input wrapper, after the input (suffix, button, unit). */
  endAddon?: ReactNode;
  /** Shows an inline clear button when the input has content. */
  clearable?: boolean;
  /** Text/node rendered inline before the input (e.g. "$"). */
  prefix?: ReactNode;
  /** Text/node rendered inline after the input (e.g. ".00"). */
  suffix?: ReactNode;
  /** Shows a character counter when `maxLength` is set. */
  showCount?: boolean;
  /**
   * When `type="password"`, renders a show/hide toggle button inside the input.
   * Toggle announces with `aria-pressed` and swaps `aria-label` between
   * "Show password" / "Hide password".
   */
  revealable?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      invalid,
      size = "md",
      startAddon,
      endAddon,
      clearable,
      prefix,
      suffix,
      showCount,
      revealable,
      type,
      value,
      defaultValue,
      maxLength,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const field = useFieldController();
    const innerRef = useRef<HTMLInputElement | null>(null);
    const setRefs = useMemo(() => mergeRefs<HTMLInputElement>(innerRef, ref), [ref]);
    const checkedRef = useControlLabelRef<HTMLInputElement>("Input", setRefs);

    const handleClear = useCallback(() => {
      const input = innerRef.current;
      if (!input) return;
      // Use native setter so controlled consumers receive a proper event.
      const proto = Object.getPrototypeOf(input) as typeof HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (setter) setter.call(input, "");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      // Synthesize change for React consumers that listen via onChange.
      const event = new Event("change", { bubbles: true });
      input.dispatchEvent(event);
      input.focus();
    }, []);

    const input = useInput({
      type,
      defaultValue: defaultValue === undefined ? undefined : String(defaultValue),
      value: value === undefined ? undefined : String(value),
      maxLength,
      clearable,
      showCount,
      revealable,
      id: props.id,
      describedBy,
      invalid,
      disabled: props.disabled,
      readOnly: props.readOnly,
      field,
      onClear: handleClear,
    });

    // A native reset puts the input back to its default value: the count and the clear button
    // follow it. (A value the owner holds stays as the owner has it.)
    useFormReset(innerRef, () => input.setValue(innerRef.current?.defaultValue ?? ""));

    const sizeClass = size === "sm" ? "wui-input--sm" : size === "lg" ? "wui-input--lg" : "";
    const hasAddons = Boolean(startAddon || endAddon);
    const showReveal = input.hasRevealToggle();
    const hasGroupChrome = Boolean(
      hasAddons || clearable || prefix || suffix || showCount || showReveal,
    );
    const resolvedDisabled = input.isDisabled();

    const inputEl = (
      <input
        {...domProps(input.getInputProps(), {
          ref: checkedRef,
          className: cn(
            "wui-input",
            sizeClass,
            resolvedDisabled && "wui-input--disabled",
            (hasAddons || hasGroupChrome) && "wui-input--with-addons",
            !hasGroupChrome && className,
          ),
          value: value as string | undefined,
          defaultValue: defaultValue as string | undefined,
          maxLength,
          // React asks a field that is given a value for an `onChange`; Core takes the typing from
          // the input event.
          onChange: value === undefined ? undefined : keepTyped,
          ...props,
        })}
      />
    );

    if (!hasGroupChrome) return inputEl;

    return (
      <div
        {...domProps(input.getGroupProps(), {
          className: cn("wui-input-group", sizeClass, className),
        })}
      >
        {startAddon && <span className="wui-input-group__addon">{startAddon}</span>}
        {prefix && <span className="wui-input-group__prefix">{prefix}</span>}
        {inputEl}
        {showCount && (
          <span {...domProps(input.getCountProps(), { className: "wui-input-group__count" })}>
            {input.getCountText()}
          </span>
        )}
        {input.hasClearButton() && (
          <button {...domProps(input.getClearProps(), { className: "wui-input-group__clear" })}>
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
          </button>
        )}
        {showReveal && (
          <button {...domProps(input.getRevealProps(), { className: "wui-input-group__reveal" })}>
            {input.isRevealed() ? (
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" x2="23" y1="1" y2="23" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
        {suffix && <span className="wui-input-group__suffix">{suffix}</span>}
        {endAddon && <span className="wui-input-group__addon">{endAddon}</span>}
      </div>
    );
  },
);
Input.displayName = "Input";
