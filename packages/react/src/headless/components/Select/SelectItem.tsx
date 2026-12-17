"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";
import { useListboxOption } from "./use-listbox-items";

export interface SelectItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  children: ReactNode;
}

export function SelectItem({ value, children, ...props }: SelectItemProps) {
  const { controller, options } = useSelectContext();
  // The trigger shows a chosen item by its text, when the item is plain text.
  const label = typeof children === "string" ? children : value;
  const ref = useListboxOption(options, { value, label });

  // An option takes no focus: the list holds it and points at the highlighted option.
  return (
    <div ref={ref} {...domProps(controller.getItemProps(controller.indexOf(value)), props)}>
      {children}
    </div>
  );
}
