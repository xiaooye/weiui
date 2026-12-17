"use client";
import {
  forwardRef,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import { useSwitch } from "../../headless/components/Switch/use-switch";
import { useChoiceFormReset } from "../../headless/hooks/use-choice-form-reset";
import { useControlLabelRef, useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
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
  /**
   * Called with the checked state a click asks for. The platform's `onChange` (the input's own
   * event) is accepted too.
   */
  onCheckedChange?: (checked: boolean) => void;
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
      onCheckedChange,
      disabled,
      "aria-describedby": describedBy,
      ...props
    },
    ref,
  ) => {
    const ctx = useFieldContext();
    useOwnerHeldDiagnostics(
      "Switch",
      { checked, onChange: props.onChange, onCheckedChange, disabled },
      [["checked", ["onChange", "onCheckedChange"]]],
    );
    const controller = useSwitch({
      diagnostics: false,
      id: id ?? ctx?.fieldId,
      defaultChecked,
      checked,
      onCheckedChange,
      disabled: disabled ?? ctx?.disabled,
      // An explicit `invalid` first, then the enclosing field's error.
      invalid: Boolean(invalid ?? ctx?.hasError),
    });
    const innerRef = useRef<HTMLInputElement | null>(null);
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, innerRef), [ref]);
    const checkedRef = useControlLabelRef<HTMLInputElement>("Switch", setRef);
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
            ref={checkedRef}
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
