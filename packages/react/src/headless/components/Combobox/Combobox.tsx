"use client";
import { type ReactNode, useRef } from "react";
import { useListboxOptions } from "../../hooks/use-listbox-items";
import { ComboboxContext } from "./ComboboxContext";
import { useCombobox } from "./use-combobox";

export interface ComboboxProps {
  children: ReactNode;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function Combobox({ children, defaultValue = "", onValueChange }: ComboboxProps) {
  const controller = useCombobox({ defaultValue, onValueChange });
  const options = useListboxOptions();
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <ComboboxContext.Provider value={{ controller, options, inputRef }}>
      {children}
    </ComboboxContext.Provider>
  );
}
