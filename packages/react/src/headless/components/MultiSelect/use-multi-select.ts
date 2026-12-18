import {
  type CollectionItem,
  createMultiSelectController,
  type MultiSelectController,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseMultiSelectOptions<Item extends CollectionItem> {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The multi-select's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The control's label: the search field is named by it. */
  label?: string;
  /** The options to choose from. */
  items: readonly Item[];
  /** Whether the arrow keys wrap from the last option to the first and back. @default false */
  loop?: boolean;
  /** The chosen values, when the owner holds them. */
  value?: readonly string[];
  /** The values chosen at first, when the multi-select holds its own. */
  defaultValue?: readonly string[];
  /** Called with the values an interaction asks for. */
  onValueChange?: (value: string[]) => void;
  /** How many values may be chosen at most. */
  max?: number;
  /** Search text that matches no item can be created, through `onCreate`. */
  creatable?: boolean;
  /** Called with the trimmed search text to create. */
  onCreate?: (value: string) => void;
  disabled?: boolean;
  /** The list shows its loading status in place of items. */
  loading?: boolean;
  /** Lists the options group by group, by each one's `group` (Core's `MultiSelectOption`). */
  grouped?: boolean;
}

/**
 * Core's multi-select, bound to the calling component: the component renders again when the
 * multi-select changes, and the controller always reads the options of the latest render.
 */
export function useMultiSelect<Item extends CollectionItem>(
  options: UseMultiSelectOptions<Item>,
): MultiSelectController<Item> {
  const generatedId = useId("multi-select");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("MultiSelect", options, [["value", "onValueChange"]]);
  const text = useLocalizedOptions("multiSelect");
  const [controller] = useCoreController(() =>
    createMultiSelectController<Item>({
      ...text,
      id: options.id ?? generatedId,
      label: () => latest.current.label,
      items: () => latest.current.items,
      loop: () => latest.current.loop ?? false,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.([...next]),
      max: () => latest.current.max,
      creatable: () => latest.current.creatable ?? false,
      onCreate: (text) => latest.current.onCreate?.(text),
      disabled: () => latest.current.disabled ?? false,
      loading: () => latest.current.loading ?? false,
      grouped: () => latest.current.grouped ?? false,
      // The list is rendered only while open.
      closedContent: "unmounted",
    }),
  );
  return controller;
}
