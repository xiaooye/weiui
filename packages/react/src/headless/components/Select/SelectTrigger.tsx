"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useFieldValidity } from "../Form/use-field-validity";
import { useSelectContext } from "./SelectContext";

export interface SelectTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Trigger content, typically SelectValue and an affordance for opening the choices. */
  children: ReactNode;
}

export function SelectTrigger({ children, ...props }: SelectTriggerProps) {
  const { controller, triggerRef, name } = useSelectContext();
  // Where a person, and assistive technology, meet the select: its validity is shown here.
  const validity = useFieldValidity(name);

  return (
    <button ref={triggerRef} {...domProps(validity(controller.getTriggerProps()), props)}>
      {children}
    </button>
  );
}
