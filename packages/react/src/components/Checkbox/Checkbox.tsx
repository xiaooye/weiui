"use client";
import {
  forwardRef,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useCheckbox } from "../../headless/components/Checkbox/use-checkbox";
import { useChoiceFormReset } from "../../headless/hooks/use-choice-form-reset";
import { useControlLabelRef, useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";
import { computeFieldDescribedBy, useFieldContext } from "../Field/Field";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  /** Visible label rendered next to the checkbox. */
  label?: string;
  /** Renders the mixed/partial state; toggled back to checked on click. */
  indeterminate?: boolean;
  /** Marks the checkbox as invalid. Falls back to the parent `<Field>` error state when omitted. */
  invalid?: boolean;
  /** Visual size. Controls the box dimensions and label font size. @default "md" */
  size?: "sm" | "md" | "lg";
  /** Token-driven check + border color when the box is checked. @default "primary" */
  color?: "primary" | "success" | "warning" | "destructive";
  /** Helper text rendered beneath the label and wired to `aria-describedby`. */
  description?: ReactNode;
  /** When truthy, marks the input invalid. A string renders the message wired to `aria-describedby`. */
  error?: boolean | string;
  /**
   * Called with the checked state a click asks for. The platform's `onChange` (the input's own
   * event) is accepted too.
   */
  onCheckedChange?: (checked: boolean) => void;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      className,
      id,
      indeterminate,
      invalid,
      size = "md",
      color = "primary",
      description,
      error,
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
    const hasDescription = description != null;
    const hasErrorString = typeof error === "string" && error.length > 0;
    useOwnerHeldDiagnostics(
      "Checkbox",
      { checked, onChange: props.onChange, onCheckedChange, disabled },
      [["checked", ["onChange", "onCheckedChange"]]],
    );
    const controller = useCheckbox({
      diagnostics: false,
      id: id ?? ctx?.fieldId,
      defaultChecked,
      checked,
      indeterminate,
      onCheckedChange,
      disabled: disabled ?? ctx?.disabled,
      // An explicit `invalid` first, then the enclosing field's error, then this checkbox's own.
      invalid: Boolean(
        invalid ??
          ctx?.hasError ??
          (typeof error === "boolean" ? error : hasErrorString || undefined),
      ),
    });

    const innerRef = useRef<HTMLInputElement | null>(null);
    const setRef = useMemo(() => mergeRefs<HTMLInputElement>(ref, innerRef), [ref]);
    const checkedRef = useControlLabelRef<HTMLInputElement>("Checkbox", setRef);
    useChoiceFormReset(controller, innerRef);

    // The mixed state is a property of the input element, not an attribute: it is set on the node,
    // when it changes. A click clears it in the browser, and it stays cleared until the owner
    // changes `indeterminate` again.
    const mixed = controller.isIndeterminate();
    useEffect(() => {
      if (innerRef.current) innerRef.current.indeterminate = mixed;
    }, [mixed]);

    // The label's `htmlFor` is Core's, and is also written out on the element below: a linter
    // cannot see it inside a spread.
    const labelProps = domProps<LabelHTMLAttributes<HTMLLabelElement>>(controller.getLabelProps());
    const sizeClass = size === "sm" ? "wui-checkbox--sm" : size === "lg" ? "wui-checkbox--lg" : "";
    const colorClass = color !== "primary" ? `wui-checkbox--color-${color}` : "";
    return (
      <div
        {...domProps(controller.getRootProps())}
        className={cn("wui-checkbox", sizeClass, colorClass, className)}
      >
        <div className="wui-checkbox__row">
          <input
            ref={checkedRef}
            {...domProps(
              controller.getInputProps({
                description: hasDescription,
                error: hasErrorString,
                describedBy: {
                  before: describedBy,
                  after: computeFieldDescribedBy(ctx, undefined),
                },
              }),
              props,
            )}
            className="wui-checkbox__input"
          />
          {label && (
            <label {...labelProps} htmlFor={labelProps.htmlFor} className="wui-checkbox__label">
              {label}
            </label>
          )}
        </div>
        {hasDescription && (
          <p {...domProps(controller.getDescriptionProps())} className="wui-checkbox__description">
            {description}
          </p>
        )}
        {hasErrorString && (
          <p {...domProps(controller.getErrorProps())} className="wui-checkbox__error">
            {error}
          </p>
        )}
      </div>
    );
  },
);
Checkbox.displayName = "Checkbox";
