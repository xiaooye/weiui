"use client";
import { Children, forwardRef, isValidElement, type ReactNode } from "react";
import {
  ToggleGroupContext,
  useToggleGroupContext,
} from "../../headless/components/ToggleGroup/ToggleGroupContext";
import { useToggleGroup } from "../../headless/components/ToggleGroup/use-toggle-group";
import { useOwnerHeldDiagnostics, useUniqueValue } from "../../headless/hooks/use-diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { FormValue } from "../../headless/utils/form-value";
import { cn } from "../../utils/cn";

export interface ToggleGroupProps {
  /** Selection mode: one item or many. @default "single" */
  type?: "single" | "multiple";
  /** Controlled selected value(s). Pair with onValueChange. */
  value?: string | string[];
  /** Initial selected value(s) for uncontrolled mode. */
  defaultValue?: string | string[];
  /** Called when the selection changes. */
  onValueChange?: (value: string | string[]) => void;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** ToggleGroupItem children. */
  children: ReactNode;
  /** Accessible label for the toggle group. */
  label?: string;
  /** Layout orientation. @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Visual size. Controls item height, padding, and font size. @default "md" */
  size?: "sm" | "md" | "lg";
  /** The name each pressed value is submitted under with a native form. */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while nothing is pressed. */
  required?: boolean;
}

/** The props' one value or many, as the list of pressed items the group holds. */
function asList(value: string | string[] | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  return Array.isArray(value) ? value : value ? [value] : [];
}

/**
 * The first item's value, read from the children as given rather than from the page, so that it is
 * there from the first render, on the server too.
 */
function firstItemValue(children: ReactNode): string | undefined {
  let first: string | undefined;
  Children.forEach(children, (child) => {
    if (
      first === undefined &&
      isValidElement<{ value?: unknown }>(child) &&
      typeof child.props.value === "string"
    )
      first = child.props.value;
  });
  return first;
}

export const ToggleGroup = forwardRef<HTMLDivElement, ToggleGroupProps>(
  (
    {
      type = "single",
      value: controlled,
      defaultValue,
      onValueChange,
      disabled,
      className,
      children,
      label,
      orientation = "horizontal",
      size = "md",
      name,
      form,
      required,
    },
    ref,
  ) => {
    useOwnerHeldDiagnostics("ToggleGroup", { value: controlled, onValueChange, disabled }, [
      ["value", "onValueChange"],
    ]);
    const controller = useToggleGroup({
      diagnostics: false,
      type,
      defaultValue: asList(defaultValue),
      value: asList(controlled),
      // Single mode reports one value, `""` for none; multiple mode the list.
      onValueChange: (next) => onValueChange?.(type === "single" ? (next[0] ?? "") : next),
      disabled,
      orientation,
      label,
      firstItem: firstItemValue(children),
    });

    return (
      <ToggleGroupContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps(controller.getRootProps())}
          className={cn(
            "wui-toggle-group",
            orientation === "vertical" && "wui-toggle-group--vertical",
            size === "sm" && "wui-toggle-group--sm",
            size === "lg" && "wui-toggle-group--lg",
            className,
          )}
        >
          {children}
          <FormValue
            component="toggle-group"
            name={name}
            form={form}
            required={required}
            disabled={disabled}
            value={asList(controlled) ?? controller.getState().value}
            // Values the owner holds stay as the owner has them.
            onReset={() =>
              controlled === undefined && controller.syncValue(asList(defaultValue) ?? [])
            }
          />
        </div>
      </ToggleGroupContext.Provider>
    );
  },
);
ToggleGroup.displayName = "ToggleGroup";

export interface ToggleGroupItemProps {
  /** Unique value identifying this item. Reported to the ToggleGroup onValueChange. */
  value: string;
  /** Disables this item independently of the group. */
  disabled?: boolean;
  /** Item content — typically an icon or label. */
  children: ReactNode;
  /** Additional CSS classes merged onto the item. */
  className?: string;
}

export const ToggleGroupItem = forwardRef<HTMLButtonElement, ToggleGroupItemProps>(
  ({ value, disabled, className, children, ...props }, ref) => {
    const { controller } = useToggleGroupContext();
    useUniqueValue(controller, "ToggleGroup", "ToggleGroupItem", value);
    return (
      <button
        ref={ref}
        {...domProps(controller.getItemProps(value, disabled), props)}
        className={cn("wui-toggle-group__item", className)}
      >
        {children}
      </button>
    );
  },
);
ToggleGroupItem.displayName = "ToggleGroupItem";
