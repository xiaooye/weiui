"use client";
import type { InputHTMLAttributes } from "react";
import { domProps } from "../../utils/dom-props";
import { useComboboxContext } from "./ComboboxContext";

export interface ComboboxInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value"> {
  placeholder?: string;
}

export function ComboboxInput({ onChange, ...props }: ComboboxInputProps) {
  const { controller, inputRef } = useComboboxContext();

  return (
    <input
      ref={inputRef}
      type="text"
      {...domProps(controller.getInputProps(), props)}
      // React names the event of each keystroke `onChange`; Core keeps what was typed.
      onChange={(event) => {
        onChange?.(event);
        if (!event.defaultPrevented) controller.setInputValue(event.currentTarget.value);
      }}
    />
  );
}
