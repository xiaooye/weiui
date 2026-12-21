import { type AccordionController, createAccordionController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseAccordionOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** Expansion mode: one item at a time, or many. @default "single" */
  type?: "single" | "multiple";
  /** The items open at first, when the accordion holds its own state. */
  defaultValue?: readonly string[];
  /** The open items, when the owner holds the state. */
  value?: readonly string[];
  /** Called with the open items an interaction asks for. */
  onValueChange?: (value: string[]) => void;
  /** How a closed panel is kept out of reach: see `AccordionOptions` in `@weiui/core`. */
  closedContent?: "hidden" | "inert";
}

/**
 * Core's accordion, bound to the calling component: the component renders again when the accordion
 * changes, and the controller always reads the options of the latest render.
 */
export function useAccordion(options: UseAccordionOptions): AccordionController {
  const generatedId = useId("accordion");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Accordion", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createAccordionController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      closedContent: options.closedContent,
      type: () => latest.current.type ?? "single",
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.([...next]),
    }),
  );
  return controller;
}
