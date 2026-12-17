import { type ChoiceController, createCheckboxController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseCheckboxOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The native input's ID, which its label points at. Generated when absent. */
  id?: string;
  /** Whether the box is checked at first, when the checkbox holds its own state. */
  defaultChecked?: boolean;
  /** Whether the box is checked, when the owner holds the state. */
  checked?: boolean;
  /** The mixed state, held by the owner: a click asks for "checked", and the owner clears it. */
  indeterminate?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** Called with the checked state an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
}

/**
 * Core's checkbox over a native input, bound to the calling component: the component renders
 * again when the checkbox changes, and the controller always reads the options of the latest render.
 */
export function useCheckbox(options: UseCheckboxOptions): ChoiceController {
  const generatedId = useId("checkbox");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Checkbox", options, [["checked", "onCheckedChange"]]);
  const [controller] = useCoreController(() =>
    createCheckboxController({
      id: () => latest.current.id ?? generatedId,
      control: "input",
      defaultChecked: options.defaultChecked,
      checked: () => latest.current.checked,
      indeterminate: () => latest.current.indeterminate,
      disabled: () => latest.current.disabled ?? false,
      invalid: () => latest.current.invalid ?? false,
      onCheckedChange: (checked) => latest.current.onCheckedChange?.(checked),
    }),
  );
  return controller;
}
