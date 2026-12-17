import type { ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { AccordionItemContext, useAccordionContext } from "./AccordionContext";

export interface AccordionItemProps {
  value: string;
  children: ReactNode;
}

export function AccordionItem({ value, children }: AccordionItemProps) {
  const { controller } = useAccordionContext();
  return (
    <AccordionItemContext.Provider value={{ value, disabled: false }}>
      <div {...domProps(controller.getItemProps(value))}>{children}</div>
    </AccordionItemContext.Provider>
  );
}
