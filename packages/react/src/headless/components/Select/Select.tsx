"use client";
import type { ReactNode } from "react";
import { SelectContext } from "./SelectContext";
import { useListboxOptions } from "./use-listbox-items";
import { useSelect } from "./use-select";

export interface SelectProps {
  children: ReactNode;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export function Select({ children, defaultValue = "", value, onValueChange }: SelectProps) {
  const controller = useSelect({ defaultValue, value, onValueChange });
  const options = useListboxOptions();
  return (
    <SelectContext.Provider value={{ controller, options }}>{children}</SelectContext.Provider>
  );
}
