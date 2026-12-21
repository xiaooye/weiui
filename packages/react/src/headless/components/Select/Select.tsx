"use client";
import { Children, isValidElement, type ReactNode, useRef } from "react";
import { useListboxOptions } from "../../hooks/use-listbox-items";
import { FormValue } from "../../utils/form-value";
import { SelectContext } from "./SelectContext";
import { SelectItem } from "./SelectItem";
import { useSelect } from "./use-select";

export interface SelectProps {
  /** SelectTrigger, SelectContent and their SelectItem choices; these parts share the selection controller. */
  children: ReactNode;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  /** The name the value is submitted under with a native form. */
  name?: string;
  /** The ID of the form the value is submitted with, when not the one it sits in. */
  form?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
}

/** The text each `SelectItem` among `children` stands for, by its value: a plain string, else the value. */
function declaredItemLabels(children: ReactNode, into = new Map<string, string>()) {
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: unknown; children?: ReactNode }>(child)) return;
    const { value, children: inner } = child.props;
    if (child.type === SelectItem && typeof value === "string")
      into.set(value, typeof inner === "string" ? inner : value);
    else declaredItemLabels(inner, into);
  });
  return into;
}

export function Select({
  children,
  defaultValue = "",
  value,
  onValueChange,
  name,
  form,
  required,
}: SelectProps) {
  const controller = useSelect({ defaultValue, value, onValueChange });
  const options = useListboxOptions();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  return (
    <SelectContext.Provider
      value={{
        controller,
        options,
        triggerRef,
        declaredLabels: declaredItemLabels(children),
        value: value ?? controller.getState().value,
        name,
      }}
    >
      {children}
      <FormValue
        component="select"
        name={name}
        form={form}
        required={required}
        value={value ?? controller.getState().value}
        control={controller.getTriggerProps().attributes?.id as string | undefined}
        // A value the owner holds stays as the owner has it.
        onReset={() => value === undefined && controller.syncValue(defaultValue)}
      />
    </SelectContext.Provider>
  );
}
