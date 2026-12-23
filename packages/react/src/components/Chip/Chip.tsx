// Generated from packages/core/src/blueprint/components/chip.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated dcf736da75bf39b0
"use client";
import {
  chipStrings as chipDefaults,
  removeKeepingFocus,
  semanticPart,
  textContentOf,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useGroupStrings, useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** The classes of Chip's variants, by prop and value. */
const chipVariants = {
  color: {
    default: "",
    primary: "wui-chip--primary",
    success: "wui-chip--success",
    warning: "wui-chip--warning",
    destructive: "wui-chip--destructive",
  },
  size: { sm: "wui-chip--sm", md: "", lg: "wui-chip--lg" },
  variant: { filled: "", outlined: "wui-chip--outlined" },
} as const;

export interface ChipProps
  extends Omit<
    ComponentPropsWithoutRef<"button">,
    "children" | "color" | "disabled" | "icon" | "onRemove" | "size" | "variant"
  > {
  /** Out of reach: no press and no remove button. */
  disabled?: boolean;
  /** @remarks Semantic color of the chip. */
  color?: "default" | "primary" | "success" | "warning" | "destructive";
  /** @remarks Chip height, padding and typography scale. */
  size?: "sm" | "md" | "lg";
  /** @remarks Filled or outlined appearance of the chip. */
  variant?: "filled" | "outlined";
  /** Handles the remove event. */
  onRemove?: () => void;
  /** The content of its `icon` slot. */
  icon?: ReactNode;
  /** Visible chip label and optional icon. */
  children?: ReactNode;
}

export const Chip = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLElement, ChipProps>(function Chip(
    {
      disabled = false,
      color: suppliedColor,
      size: suppliedSize,
      variant: suppliedVariant,
      onRemove,
      icon,
      children,
      className,
      style,
      ...rest
    },
    ref,
  ) {
    const configured = useProvided().defaults?.Chip;
    const color = suppliedColor === undefined ? (configured?.color ?? "default") : suppliedColor;
    const size = suppliedSize === undefined ? (configured?.size ?? "md") : suppliedSize;
    const variant =
      suppliedVariant === undefined ? (configured?.variant ?? "filled") : suppliedVariant;
    const chipStrings = useGroupStrings("chip", chipDefaults);
    const [localLabel, setLocalLabel] = useState("");
    const chipRef = useRef<HTMLSpanElement>(null);
    const rootRef = useRef<HTMLElement>(null);
    const labelRef = useRef<HTMLSpanElement>(null);
    useEffect(() => {
      setLocalLabel(textContentOf(labelRef.current));
    });
    const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, rootRef), [ref]);
    return rest.onClick !== undefined ? (
      <span
        ref={chipRef}
        {...semanticPart("chip", "root")}
        aria-disabled={disabled ? "true" : undefined}
        data-disabled={disabled ? "" : undefined}
        style={{ ...style }}
        className={cn(
          "wui-chip",
          disabled && "wui-chip--disabled",
          "wui-chip--clickable",
          chipVariants.color[color],
          chipVariants.size[size],
          chipVariants.variant[variant],
          className,
        )}
      >
        <button
          ref={setRef as Ref<HTMLButtonElement>}
          {...rest}
          type="button"
          disabled={disabled}
          className="wui-chip__action"
        >
          {icon != null ? (
            <span aria-hidden="true" className="wui-chip__icon">
              {icon}
            </span>
          ) : null}
          <span ref={labelRef} className="wui-chip__label">
            {children}
          </span>
        </button>
        {onRemove !== undefined && !disabled ? (
          <button
            type="button"
            aria-label={chipStrings?.remove(localLabel)}
            onClick={() => {
              removeKeepingFocus(chipRef.current ?? rootRef.current, () => onRemove?.());
            }}
            className="wui-chip__remove"
          >
            {"×"}
          </button>
        ) : null}
      </span>
    ) : (
      <span
        ref={setRef as Ref<HTMLSpanElement>}
        {...semanticPart("chip", "root")}
        {...rest}
        aria-disabled={disabled ? "true" : undefined}
        data-disabled={disabled ? "" : undefined}
        style={{ ...style }}
        className={cn(
          "wui-chip",
          disabled && "wui-chip--disabled",
          chipVariants.color[color],
          chipVariants.size[size],
          chipVariants.variant[variant],
          className,
        )}
      >
        {icon != null ? (
          <span aria-hidden="true" className="wui-chip__icon">
            {icon}
          </span>
        ) : null}
        <span ref={labelRef} className="wui-chip__label">
          {children}
        </span>
        {onRemove !== undefined && !disabled ? (
          <button
            type="button"
            aria-label={chipStrings?.remove(localLabel)}
            onClick={() => {
              removeKeepingFocus(chipRef.current ?? rootRef.current, () => onRemove?.());
            }}
            className="wui-chip__remove"
          >
            {"×"}
          </button>
        ) : null}
      </span>
    );
  }),
  { displayName: "Chip" },
);
