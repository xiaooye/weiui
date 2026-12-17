import { type ComboboxController, createComboboxController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseComboboxOptions {
  /** The combobox's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The value chosen at first. */
  defaultValue?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
}

/**
 * Core's combobox, bound to the calling component: the component renders again when the combobox
 * changes, and the controller always reads the options of the latest render.
 */
export function useCombobox(options: UseComboboxOptions): ComboboxController {
  const generatedId = useId("combobox");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createComboboxController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      // The list is rendered only while open.
      closedContent: "unmounted",
      openOnFocus: true,
    }),
  );
  return controller;
}
