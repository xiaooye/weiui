import type { AccordionController } from "@weiui/core";
import { createContext, useContext } from "react";
import { requireRoot } from "../../utils/diagnostics";

/**
 * A new object on every render of the accordion, so that every part under it renders again and
 * reads the controller afresh.
 */
export interface AccordionContextValue {
  controller: AccordionController;
}

export const AccordionContext = createContext<AccordionContextValue | null>(null);

export function useAccordionContext(): AccordionContextValue {
  const ctx = useContext(AccordionContext);
  return requireRoot(ctx, "Accordion");
}

export interface AccordionItemContextValue {
  value: string;
  disabled: boolean;
}

export const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

export function useAccordionItemContext(): AccordionItemContextValue {
  const ctx = useContext(AccordionItemContext);
  return requireRoot(ctx, "AccordionItem");
}
