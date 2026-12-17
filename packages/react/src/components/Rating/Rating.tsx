"use client";
import { forwardRef, type ReactNode, useRef, useState } from "react";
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
      value: controlled,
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
    const [internal, setInternal] = useState(defaultValue);
    const value = controlled ?? internal;
    const [hoverValue, setHoverValue] = useState<number | null>(null);
    const starsRef = useRef<(HTMLButtonElement | null)[]>([]);

    const isInteractive = !disabled && !readOnly;

    const setValue = (v: number) => {
      if (disabled || readOnly) return;
      if (controlled === undefined) setInternal(v);
      onChange?.(v);
    };

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>, index: number) => {
      if (disabled || readOnly) return;
      const full = index + 1;
      if (!allowHalf) {
        if (allowClear && value === full) {
          setValue(0);
          return;
        }
        setValue(full);
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      // Use inline-start half → N - 0.5; inline-end half → full N.
      // getBoundingClientRect is viewport-origin, so left is physical; for
      // RTL documents the "first half" in the reading order is still index 0..N/2,
      // but the visible left half matches that because we reverse layout via flex.
      const localX = e.clientX - rect.left;
      const isLeftHalf = localX < rect.width / 2;
      const next = isLeftHalf ? full - 0.5 : full;
      if (allowClear && value === next) {
        setValue(0);
        return;
      }
      setValue(next);
    };

    const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
      if (disabled || readOnly) return;
      const step = allowHalf ? 0.5 : 1;
      const isIncrease = e.key === "ArrowRight" || e.key === "ArrowDown";
      const isDecrease = e.key === "ArrowLeft" || e.key === "ArrowUp";

      if (isIncrease || isDecrease) {
        e.preventDefault();
        const next = isIncrease ? Math.min(value + step, max) : Math.max(value - step, 0);
        setValue(next);
        const focusIndex = Math.max(0, Math.ceil(next) - 1);
        starsRef.current[focusIndex]?.focus();
        return;
      }

      if (e.key === "Home") {
        e.preventDefault();
        setValue(allowHalf ? 0.5 : 1);
        starsRef.current[0]?.focus();
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        setValue(max);
        starsRef.current[max - 1]?.focus();
        return;
      }
      // Unused index parameter kept for signature stability when roving focus is needed.
      void index;
    };

    // Focusable index: the star that represents the current value.
    const activeIdx = value === 0 ? 0 : Math.max(0, Math.ceil(value) - 1);

    return (
      <div
        ref={ref}
        className={cn("wui-rating", className)}
        role="radiogroup"
        aria-label={label || "Rating"}
        data-disabled={disabled || undefined}
        data-readonly={readOnly || undefined}
      >
        {Array.from({ length: max }, (_, i) => {
          const full = i + 1;
          const isFilled = i < Math.floor(value);
          const isHalf = allowHalf && value - i === 0.5;
          // Hover preview overrides the visual fill while the pointer is over
          // an interactive rating. Keyboard and real value are unaffected.
          const isHovered = hoverValue !== null && i < hoverValue;
          return (
            // biome-ignore lint/a11y/useSemanticElements: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
              key={i}
              ref={(el) => {
                starsRef.current[i] = el;
              }}
              type="button"
              className="wui-rating__star"
              data-filled={isFilled || undefined}
              data-half={isHalf || undefined}
              data-hover={isHovered || undefined}
              role="radio"
              aria-checked={full === value}
              aria-label={
                allowHalf && isHalf ? `${value} stars` : `${full} star${i === 0 ? "" : "s"}`
              }
              onClick={(e) => handleClick(e, i)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              onPointerEnter={() => {
                if (isInteractive) setHoverValue(full);
              }}
              onPointerLeave={() => {
                if (isInteractive) setHoverValue(null);
              }}
              tabIndex={i === activeIdx ? 0 : -1}
              disabled={disabled}
            >
              {icon !== undefined ? icon : isFilled || isHalf || isHovered ? "\u2605" : "\u2606"}
            </button>
          );
        })}
      </div>
    );
  },
);
Rating.displayName = "Rating";
