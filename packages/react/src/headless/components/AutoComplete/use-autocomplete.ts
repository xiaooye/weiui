import {
  type CollectionItem,
  type ComboboxController,
  createAutocompleteController,
  type ListboxFilter,
  labelContains,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseAutoCompleteOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The autocomplete's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The items to suggest from. */
  items: readonly CollectionItem[];
  /** The chosen value, when the owner holds it. */
  value?: string;
  /** The value chosen at first, when the autocomplete holds its own. */
  defaultValue?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The text, when the owner holds it. */
  inputValue?: string;
  /** The text at first; the chosen item's label while absent. */
  defaultInputValue?: string;
  /** Called with the text an interaction asks for. */
  onInputValueChange?: (inputValue: string) => void;
  /** Whether the list is open, when the owner holds that. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** Whether an item is among those the text asks for; Core's `labelContains` while absent. */
  filter?: ListboxFilter;
  /** The list opens as the field takes focus. @default true */
  openOnFocus?: boolean;
  /** The first item the text leaves is highlighted as the text changes. @default true */
  autoHighlight?: boolean;
  /** Whether the arrow keys wrap from the last item to the first and back. @default false */
  loop?: boolean;
  /** Enter, with no item highlighted, takes the text itself as the value. */
  allowCustomValue?: boolean;
  disabled?: boolean;
  /** The list shows its loading status in place of items. */
  loading?: boolean;
}

/**
 * Core's autocomplete, bound to the calling component: the component renders again when the
 * autocomplete changes, and the controller always reads the options of the latest render.
 */
export function useAutoComplete(options: UseAutoCompleteOptions): ComboboxController {
  const generatedId = useId("autocomplete");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("AutoComplete", options, [
    ["value", "onValueChange"],
    ["open", "onOpenChange"],
  ]);
  const text = useLocalizedOptions("combobox");
  const [controller] = useCoreController(() =>
    createAutocompleteController({
      ...text,
      id: options.id ?? generatedId,
      items: () => latest.current.items,
      filter: () => latest.current.filter ?? labelContains,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      defaultInputValue: options.defaultInputValue,
      inputValue: () => latest.current.inputValue,
      onInputValueChange: (next) => latest.current.onInputValueChange?.(next),
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      openOnFocus: () => latest.current.openOnFocus ?? true,
      autoHighlight: () => latest.current.autoHighlight ?? true,
      loop: () => latest.current.loop ?? false,
      allowCustomValue: () => latest.current.allowCustomValue ?? false,
      disabled: () => latest.current.disabled ?? false,
      loading: () => latest.current.loading ?? false,
      // The list is rendered only while open.
      closedContent: "unmounted",
    }),
  );
  return controller;
}
