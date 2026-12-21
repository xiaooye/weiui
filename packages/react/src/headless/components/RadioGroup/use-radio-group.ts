import { createRadioGroupController, type RadioGroupController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { readDirection } from "../../utils/page";

export interface UseRadioGroupOptions {
  /** The group's ID; the items' IDs are derived from it. Generated when absent. */
  id?: string;
  /** The `name` every radio shares. The group's ID when absent. */
  name?: string;
  /** The chosen value at first, when the group holds its own state. */
  defaultValue?: string;
  /** The chosen value, when the owner holds the state. */
  value?: string;
  /** Called with the value an interaction chooses. */
  onValueChange?: (value: string) => void;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Disables every item that does not set its own `disabled`. */
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
}

/**
 * Core's radio group, bound to the calling component: the component renders again when the group
 * changes, and the controller always reads the options of the latest render.
 */
export function useRadioGroup(options: UseRadioGroupOptions): RadioGroupController {
  const generatedId = useId("radio-group");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("RadioGroup", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createRadioGroupController({
      id: () => latest.current.id ?? generatedId,
      name: () => latest.current.name,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      onValueChange: (value) => latest.current.onValueChange?.(value),
      orientation: () => latest.current.orientation ?? "horizontal",
      disabled: () => latest.current.disabled ?? false,
      required: () => latest.current.required ?? false,
      invalid: () => latest.current.invalid ?? false,
      direction: readDirection,
    }),
  );
  return controller;
}
