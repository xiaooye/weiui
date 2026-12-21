import { type ChoiceController, createCheckboxController, type FieldController } from "@weiui/core";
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
  /** The mixed state at first, when the checkbox holds its own: a click clears it. */
  defaultIndeterminate?: boolean;
  /** The mixed state, held by the owner: a click asks for "checked", and the owner clears it. */
  indeterminate?: boolean;
  /** Without a say, its field's. */
  disabled?: boolean;
  /** Without a verdict, its field's. */
  invalid?: boolean;
  /**
   * The field it sits in: its input takes the field's control ID, and the field's description
   * and messages describe it.
   */
  field?: FieldController | null;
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
      defaultIndeterminate: options.defaultIndeterminate,
      checked: () => latest.current.checked,
      indeterminate: () => latest.current.indeterminate,
      disabled: () => latest.current.disabled,
      invalid: () => latest.current.invalid,
      field: () => latest.current.field ?? undefined,
      onCheckedChange: (checked) => latest.current.onCheckedChange?.(checked),
    }),
  );
  return controller;
}
