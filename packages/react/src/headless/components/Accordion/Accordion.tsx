"use client";
import type { ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { AccordionContext } from "./AccordionContext";
import { useAccordion } from "./use-accordion";

export interface AccordionProps {
  children: ReactNode;
  type?: "single" | "multiple";
  defaultValue?: string[];
}

export function Accordion({ children, type = "single", defaultValue = [] }: AccordionProps) {
  const controller = useAccordion({ type, defaultValue });
  return (
    <AccordionContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps())}>{children}</div>
    </AccordionContext.Provider>
  );
}
