import type { ReactNode } from "react";
import { useUniqueValue } from "../../hooks/use-diagnostics";
import { domProps } from "../../utils/dom-props";
import { AccordionItemContext, useAccordionContext } from "./AccordionContext";

export interface AccordionItemProps {
  value: string;
  children: ReactNode;
}

export function AccordionItem({ value, children }: AccordionItemProps) {
  const { controller } = useAccordionContext();
  useUniqueValue(controller, "Accordion", "AccordionItem", value);
  return (
    <AccordionItemContext.Provider value={{ value, disabled: false }}>
      <div {...domProps(controller.getItemProps(value))}>{children}</div>
    </AccordionItemContext.Provider>
  );
}
