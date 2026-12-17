"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useSelectContext } from "./SelectContext";

export interface SelectTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function SelectTrigger({ children, ...props }: SelectTriggerProps) {
  const { controller } = useSelectContext();

  return <button {...domProps(controller.getTriggerProps(), props)}>{children}</button>;
}
