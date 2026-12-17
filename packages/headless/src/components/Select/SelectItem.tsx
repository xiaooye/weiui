"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { useSelectContext } from "./SelectContext";

export interface SelectItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  children: ReactNode;
}

export function SelectItem({ value, children, onClick, ...props }: SelectItemProps) {
  const { selectedValue, onSelect } = useSelectContext();
  const isSelected = selectedValue === value;

  return (
    // biome-ignore lint/a11y/useFocusableInteractive: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    // biome-ignore lint/a11y/useKeyWithClickEvents: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    <div
      role="option"
      aria-selected={isSelected}
      data-wui-component="select"
      data-part="item"
      data-selected={isSelected ? "" : undefined}
      onClick={(e) => {
        onSelect(value, typeof children === "string" ? children : value);
        onClick?.(e);
      }}
      {...props}
    >
      {children}
    </div>
  );
}
