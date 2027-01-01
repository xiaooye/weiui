import {
  createToggleGroupController,
  type ToggleGroupController,
  type ToggleGroupValue,
} from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { readDirection } from "../../utils/page";

export interface UseToggleGroupOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The group's ID. Generated when absent. */
  id?: string;
  /** Selection mode: one item or many. @default "single" */
  type?: "single" | "multiple";
  /** The value at first, when the group holds its own state: one value or the list, either mode. */
  defaultValue?: ToggleGroupValue;
  /** The value, when the owner holds the state. */
  value?: ToggleGroupValue;
  /** Called with the value an interaction asks for: a string in `single` mode, a list in `multiple`. */
  onValueChange?: (value: ToggleGroupValue) => void;
  /** Whether the last pressed item can be let go of. @default true */
  deselectable?: boolean;
  disabled?: boolean;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** The group's accessible name. */
  label?: string;
  /** The first item's value, in render order: the Tab stop while nothing is pressed. */
  firstItem?: string;
}

/**
 * Core's toggle group, bound to the calling component: the component renders again when the group
 * changes, and the controller always reads the options of the latest render.
 */
export function useToggleGroup(options: UseToggleGroupOptions): ToggleGroupController {
  const generatedId = useId("toggle-group");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("ToggleGroup", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createToggleGroupController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      type: () => latest.current.type ?? "single",
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      deselectable: () => latest.current.deselectable ?? true,
      disabled: () => latest.current.disabled ?? false,
      orientation: () => latest.current.orientation ?? "horizontal",
      label: () => latest.current.label,
      firstItem: () => latest.current.firstItem,
      direction: readDirection,
    }),
  );
  return controller;
}
