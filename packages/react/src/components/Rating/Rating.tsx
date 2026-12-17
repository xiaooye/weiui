"use client";
import { forwardRef, type ReactNode } from "react";
import { useRating } from "../../headless/components/Rating/use-rating";
import { useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { FormValue } from "../../headless/utils/form-value";
import { cn } from "../../utils/cn";

export interface RatingProps {
  /** Controlled value. Pair with onValueChange. */
  value?: number;
  /** Initial value for uncontrolled mode. @default 0 */
  defaultValue?: number;
  /** Maximum rating (number of stars). @default 5 */
  max?: number;
  /** Called when the value changes. */
  onValueChange?: (value: number) => void;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Renders as read-only and disables user input. */
  readOnly?: boolean;
  /** Accessible label for the rating control. */
  label?: string;
  /** When true, clicking the left half of a star sets value to N - 0.5. */
  allowHalf?: boolean;
  /** Custom icon replacing the default ★/☆ glyphs. */
  icon?: ReactNode;
  /** Clicking the currently-selected rating clears it to 0. */
  allowClear?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** The name the rating is submitted under with a native form. */
  name?: string;
  /** The ID of the form the rating is submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while the rating is 0. */
  required?: boolean;
}

export const Rating = forwardRef<HTMLDivElement, RatingProps>(
  (
    {
      value,
      defaultValue = 0,
      max = 5,
      onValueChange,
      disabled,
      readOnly,
      label,
      allowHalf = false,
      icon,
      allowClear,
      className,
      name,
      form,
      required,
    },
    ref,
  ) => {
    useOwnerHeldDiagnostics("Rating", { value, onValueChange, disabled, readOnly }, [
      ["value", "onValueChange"],
    ]);
    const controller = useRating({
      diagnostics: false,
      value,
      defaultValue,
      max,
      onValueChange,
      disabled,
      readOnly,
      label,
      allowHalf,
      allowClear,
    });

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-rating", className)}
      >
        {controller.getItems().map((star) => {
          const { filled, half, hovered } = controller.getItemState(star);
          return (
            <button
              key={star}
              {...domProps(controller.getItemProps(star))}
              className="wui-rating__star"
            >
              {icon !== undefined ? icon : filled || half || hovered ? "\u2605" : "\u2606"}
            </button>
          );
        })}
        <FormValue
          component="rating"
          name={name}
          form={form}
          required={required}
          // A rating of 0 is no rating: the form is not valid while it is the one chosen.
          empty={controller.getValue() === 0}
          disabled={disabled}
          value={String(controller.getValue())}
          // A rating the owner holds stays as the owner has it.
          onReset={() => value === undefined && controller.syncValue(defaultValue)}
        />
      </div>
    );
  },
);
Rating.displayName = "Rating";
