"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { useUniqueValue } from "../../hooks/use-diagnostics";
import { useListboxOption } from "../../hooks/use-listbox-items";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";

export interface SelectItemProps extends HTMLAttributes<HTMLDivElement> {
  /** @remarks Unique option value reported when the user selects this item. */
  value: string;
  /** @remarks Visible content of this choice; plain text also supplies its label on the trigger. */
  children: ReactNode;
  /** An option that cannot be chosen: the arrows pass over it and a click does nothing. */
  disabled?: boolean;
}

export function SelectItem({ value, children, disabled, ...props }: SelectItemProps) {
  const { controller, options } = useSelectContext();
  useUniqueValue(controller, "Select", "SelectItem", value);
  // The trigger shows a chosen item by its text, when the item is plain text.
  const label = typeof children === "string" ? children : value;
  const ref = useListboxOption(options, { value, label, disabled });

  // An option takes no focus: the list holds it and points at the highlighted option.
  return (
    <div ref={ref} {...domProps(controller.getItemProps(controller.indexOf(value)), props)}>
      {children}
    </div>
  );
}
