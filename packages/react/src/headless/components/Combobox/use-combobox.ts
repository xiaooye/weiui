import { type ComboboxController, createComboboxController, type ListboxFilter } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseComboboxOptions {
  /** The combobox's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The value chosen at first, when the combobox holds its own state. */
  defaultValue?: string;
  /** The chosen value, when the owner holds the state. */
  value?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The text at first, when the combobox holds its own. Absent: the chosen item's label. */
  defaultInputValue?: string;
  /** The text in the field, when the owner holds it. */
  inputValue?: string;
  /** Called with the text an interaction asks for. */
  onInputValueChange?: (value: string) => void;
  /** Whether the list opens as the field takes focus. @default true */
  openOnFocus?: boolean;
  /** Whether the first match is highlighted as the text changes. */
  autoHighlight?: boolean;
  /** Whether the arrow keys wrap from the last option to the first and back. @default true */
  loop?: boolean;
  /** Out of reach: the field takes no input, and the list does not open. */
  disabled?: boolean;
  /** Whether the list is open, when the owner holds it. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Narrows the items to those the text asks for (`labelContains`); without one, every item is
   * shown (added 2026-12-17).
   */
  filter?: ListboxFilter;
}

/**
 * Core's combobox, bound to the calling component: the component renders again when the combobox
 * changes, and the controller always reads the options of the latest render.
 */
export function useCombobox(options: UseComboboxOptions): ComboboxController {
  const generatedId = useId("combobox");
  const latest = useLatest(options);
  const text = useLocalizedOptions("combobox");
  useOwnerHeldDiagnostics("Combobox", options, [
    ["value", "onValueChange"],
    ["inputValue", "onInputValueChange"],
    ["open", "onOpenChange"],
  ]);
  const [controller] = useCoreController(() =>
    createComboboxController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      defaultInputValue: options.defaultInputValue,
      inputValue: () => latest.current.inputValue,
      onInputValueChange: (next) => latest.current.onInputValueChange?.(next),
      // The list is rendered only while open.
      closedContent: "unmounted",
      openOnFocus: () => latest.current.openOnFocus ?? true,
      autoHighlight: () => latest.current.autoHighlight ?? false,
      loop: () => latest.current.loop ?? true,
      disabled: () => latest.current.disabled ?? false,
      open: () => latest.current.open,
      onOpenChange: (open) => latest.current.onOpenChange?.(open),
      filter: () => latest.current.filter,
    }),
  );
  return controller;
}
