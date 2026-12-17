"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxItemProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  children: ReactNode;
}

export function ComboboxItem({ value, children, onClick, ...props }: ComboboxItemProps) {
  const { selectedValue, onSelect } = useComboboxContext();
  const isSelected = selectedValue === value;

  return (
    // biome-ignore lint/a11y/useFocusableInteractive: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    // biome-ignore lint/a11y/useKeyWithClickEvents: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
    <div
      role="option"
      aria-selected={isSelected}
      data-wui-component="combobox"
      data-part="item"
      data-selected={isSelected ? "" : undefined}
      onClick={(e) => {
        const label = typeof children === "string" ? children : value;
        onSelect(value, label);
        onClick?.(e);
      }}
      {...props}
    >
      {children}
    </div>
  );
}
