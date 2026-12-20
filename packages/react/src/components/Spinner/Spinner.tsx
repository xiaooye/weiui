// Generated from packages/core/src/blueprint/components/spinner.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 494a1ea38034a63d
"use client";
import { semanticPart, spinnerStrings as spinnerDefaults } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { useGroupStrings } from "../../provider/config";
import { cn } from "../../utils/cn";

/** Says that something is in progress, and how it is named to a reader. */
export interface SpinnerProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "color" | "label" | "size"> {
  /** Its size. */
  size?: "sm" | "md" | "lg";
  /** What a reader hears. Default: the strings table's `spinner.label`. */
  label?: string;
  /** Its colour; `default` is the text's. */
  color?: "default" | "primary" | "success" | "warning" | "destructive";
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

/** Says that something is in progress, and how it is named to a reader. */
export const Spinner = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, SpinnerProps>(function Spinner(
    { size = "md", label, color = "default", children, className, style, ...rest },
    ref,
  ) {
    const spinnerStrings = useGroupStrings("spinner", spinnerDefaults);
    const widthStyle = size === "sm" ? "16px" : size === "lg" ? "32px" : "24px";
    return (
      <div
        ref={ref}
        {...semanticPart("spinner", "root")}
        role="status"
        {...rest}
        aria-label={label ?? spinnerStrings?.label}
        style={{
          ...style,
          ...(widthStyle === undefined ? {} : { width: widthStyle }),
          ...(widthStyle === undefined ? {} : { height: widthStyle }),
        }}
        className={cn(
          "wui-spinner",
          !(color === "default") && color !== undefined && `wui-spinner--${color}`,
          className,
        )}
      >
        <span className="wui-sr-only">{label ?? spinnerStrings?.label}</span>
      </div>
    );
  }),
  { displayName: "Spinner" },
);
