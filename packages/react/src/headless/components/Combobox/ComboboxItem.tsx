"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { useListboxOption } from "../../hooks/use-listbox-items";
import { domProps } from "../../utils/dom-props";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  children: ReactNode;
}

export function ComboboxItem({ value, children, ...props }: ComboboxItemProps) {
  const { controller, options } = useComboboxContext();
  // Choosing an item writes its text into the input, when the item is plain text.
  const label = typeof children === "string" ? children : value;
  const ref = useListboxOption(options, { value, label });

  // An option takes no focus: the input keeps it and points at the highlighted option.
  return (
    <div ref={ref} {...domProps(controller.getItemProps(controller.indexOf(value)), props)}>
      {children}
    </div>
  );
}
