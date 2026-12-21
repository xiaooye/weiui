// Generated from packages/core/src/blueprint/components/label.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 98d8ad28305f0874
import { semanticPart } from "@weiui/core";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";

/** A control's visible label. */
export interface LabelProps
  extends Omit<ComponentPropsWithoutRef<"label">, "children" | "disabled" | "required" | "size"> {
  /** Shows a required mark ("*") after the text. */
  required?: boolean;
  /** Its size. */
  size?: "sm" | "md" | "lg";
  /** Dims it, for a disabled control. */
  disabled?: boolean;
  /** Visible text associated with the labelled form control. */
  children?: ReactNode;
}

/** A control's visible label. */
export const Label = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLLabelElement, LabelProps>(function Label(
    { required = false, size = "md", disabled = false, children, className, ...rest },
    ref,
  ) {
    return (
      <label
        ref={ref}
        {...semanticPart("label", "root")}
        {...rest}
        data-disabled={disabled ? "" : undefined}
        htmlFor={rest.htmlFor}
        className={cn(
          "wui-label",
          !(size === "md") && size !== undefined && `wui-label--${size}`,
          disabled && "wui-label--disabled",
          className,
        )}
      >
        {children}
        {required ? (
          <span aria-hidden="true" className="wui-label__required">
            {"*"}
          </span>
        ) : null}
      </label>
    );
  }),
  { displayName: "Label" },
);
