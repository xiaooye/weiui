"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useAccordionContext, useAccordionItemContext } from "./AccordionContext";

export interface AccordionTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function AccordionTrigger({ children, ...props }: AccordionTriggerProps) {
  const { controller } = useAccordionContext();
  const item = useAccordionItemContext();
  const disabled = props.disabled ?? item.disabled;

  return (
    <h3>
      <button {...domProps(controller.getTriggerProps(item.value, disabled), props)}>
        {children}
      </button>
    </h3>
  );
}
