import { createSelectController, type SelectController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseSelectOptions {
  /** The select's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The value chosen at first, when the select holds its own state. */
  defaultValue?: string;
  /** The chosen value, when the owner holds the state. */
  value?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Whether the arrow keys wrap from the last option to the first and back. @default true */
  loop?: boolean;
  /** Whether the list is open, when the owner holds it. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Core's select, bound to the calling component: the component renders again when the select
 * changes, and the controller always reads the options of the latest render.
 */
export function useSelect(options: UseSelectOptions): SelectController {
  const generatedId = useId("select");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Select", options, [
    ["value", "onValueChange"],
    ["open", "onOpenChange"],
  ]);
  const [controller] = useCoreController(() =>
    createSelectController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      // The list is rendered only while open.
      closedContent: "unmounted",
      loop: () => latest.current.loop ?? true,
      open: () => latest.current.open,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
    }),
  );
  return controller;
}
