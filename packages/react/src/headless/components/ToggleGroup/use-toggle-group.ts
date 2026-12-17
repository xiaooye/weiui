import { createToggleGroupController, type ToggleGroupController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseToggleGroupOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The group's ID. Generated when absent. */
  id?: string;
  /** Selection mode: one item or many. @default "single" */
  type?: "single" | "multiple";
  /** The pressed items at first, when the group holds its own state. */
  defaultValue?: readonly string[];
  /** The pressed items, when the owner holds the state. */
  value?: readonly string[];
  /** Called with the pressed items an interaction asks for. */
  onValueChange?: (value: string[]) => void;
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
      onValueChange: (next) => latest.current.onValueChange?.([...next]),
      disabled: () => latest.current.disabled ?? false,
      orientation: () => latest.current.orientation ?? "horizontal",
      label: () => latest.current.label,
      firstItem: () => latest.current.firstItem,
    }),
  );
  return controller;
}
