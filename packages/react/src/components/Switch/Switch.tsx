"use client";
import {
  forwardRef,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  type Ref,
  useMemo,
  useRef,
} from "react";
import { useChoiceFormReset } from "../../headless/components/Checkbox/use-choice-form-reset";
import { useSwitch } from "../../headless/components/Switch/use-switch";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { computeFieldDescribedBy, useFieldContext } from "../Field/Field";

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Visible label rendered next to the switch. */
  label?: string;
  /** Marks the switch as invalid. Falls back to the parent `<Field>` error state when omitted. */
  invalid?: boolean;
  /** Visual size. Controls the track and thumb dimensions. @default "md" */
  size?: "sm" | "md" | "lg";
  /** Decorative label rendered inside the track when the switch is on. */
  onLabel?: ReactNode;
  /** Decorative label rendered inside the track when the switch is off. */
  offLabel?: ReactNode;
}

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (value: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(value);
      else (ref as React.MutableRefObject<T | null>).current = value;
    }
  };
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  (
    {
      label,
      className,
      id,
      invalid,
      size = "md",
      onLabel,
      offLabel,
      checked,
      defaultChecked,
      disabled,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const ctx = useFieldContext();
    const controller = useSwitch({
      id: id ?? ctx?.fieldId,
      defaultChecked,
      checked,
      disabled: disabled ?? ctx?.disabled,
      // An explicit `invalid` first, then the enclosing field's error.
      invalid: Boolean(invalid ?? ctx?.hasError),
    });
    const innerRef = useRef<HTMLInputElement | null>(null);
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, innerRef), [ref]);
    useChoiceFormReset(controller, innerRef);
    // The label's `htmlFor` is Core's, and is also written out on the element below: a linter
    // cannot see it inside a spread.
    const labelProps = domProps<LabelHTMLAttributes<HTMLLabelElement>>(controller.getLabelProps());
    const sizeClass = size === "sm" ? "wui-switch--sm" : size === "lg" ? "wui-switch--lg" : "";
    const hasTrackLabels = onLabel != null || offLabel != null;
    return (
      <div
        {...domProps(controller.getRootProps())}
        className={cn(
          "wui-switch",
          sizeClass,
          hasTrackLabels && "wui-switch--with-track-labels",
          className,
        )}
      >
        <span className="wui-switch__control">
          <input
            ref={setRef}
            {...domProps(
              controller.getInputProps({
                describedBy: {
                  before: describedBy,
                  after: computeFieldDescribedBy(ctx, undefined),
                },
              }),
              props,
            )}
            className="wui-switch__input"
          />
          {hasTrackLabels && (
            <>
              {onLabel != null && (
                <span
                  className="wui-switch__track-label wui-switch__track-label--on"
                  aria-hidden="true"
                >
                  {onLabel}
                </span>
              )}
              {offLabel != null && (
                <span
                  className="wui-switch__track-label wui-switch__track-label--off"
                  aria-hidden="true"
                >
                  {offLabel}
                </span>
              )}
            </>
          )}
        </span>
        {label && (
          <label {...labelProps} htmlFor={labelProps.htmlFor} className="wui-switch__label">
            {label}
          </label>
        )}
      </div>
    );
  },
);
Switch.displayName = "Switch";
