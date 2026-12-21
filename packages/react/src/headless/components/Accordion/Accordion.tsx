"use client";
import type { ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { AccordionContext } from "./AccordionContext";
import { useAccordion } from "./use-accordion";

export interface AccordionProps {
  children: ReactNode;
  type?: "single" | "multiple";
  /** The open items at first, when the accordion holds its own state. */
  defaultValue?: string[];
  /** The open items, when the owner holds them. */
  value?: string[];
  /** Called with the open items a toggle asks for. */
  onValueChange?: (value: string[]) => void;
}

export function Accordion({
  children,
  type = "single",
  defaultValue = [],
  value,
  onValueChange,
}: AccordionProps) {
  const controller = useAccordion({ type, defaultValue, value, onValueChange });
  return (
    <AccordionContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps())}>{children}</div>
    </AccordionContext.Provider>
  );
}
