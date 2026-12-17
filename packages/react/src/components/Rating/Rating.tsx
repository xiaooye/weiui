"use client";
import { forwardRef, type ReactNode } from "react";
import { useRating } from "../../headless/components/Rating/use-rating";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface RatingProps {
  /** Controlled value. Pair with onChange. */
  value?: number;
  /** Initial value for uncontrolled mode. @default 0 */
  defaultValue?: number;
  /** Maximum rating (number of stars). @default 5 */
  max?: number;
  /** Called when the value changes. */
  onChange?: (value: number) => void;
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
}

export const Rating = forwardRef<HTMLDivElement, RatingProps>(
  (
    {
      value,
      defaultValue = 0,
      max = 5,
      onChange,
      disabled,
      readOnly,
      label,
      allowHalf = false,
      icon,
      allowClear,
      className,
    },
    ref,
  ) => {
    const controller = useRating({
      value,
      defaultValue,
      max,
      onValueChange: onChange,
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
      </div>
    );
  },
);
Rating.displayName = "Rating";
