import { type ChoiceController, createSwitchController, type FieldController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseSwitchOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The native input's ID, which its label points at. Generated when absent. */
  id?: string;
  /** Whether the switch is on at first, when the switch holds its own state. */
  defaultChecked?: boolean;
  /** Whether the switch is on, when the owner holds the state. */
  checked?: boolean;
  /** Without a say, its field's. */
  disabled?: boolean;
  /** Without a verdict, its field's. */
  invalid?: boolean;
  /**
   * The field it sits in: its input takes the field's control ID, and the field's description
   * and messages describe it.
   */
  field?: FieldController | null;
  /** Called with the state an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
}

/**
 * Core's switch over a native checkbox input, bound to the calling component: the component
 * renders again when the switch changes, and the controller always reads the options of the latest
 * render.
 */
export function useSwitch(options: UseSwitchOptions): ChoiceController {
  const generatedId = useId("switch");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Switch", options, [["checked", "onCheckedChange"]]);
  const [controller] = useCoreController(() =>
    createSwitchController({
      id: () => latest.current.id ?? generatedId,
      control: "input",
      defaultChecked: options.defaultChecked,
      checked: () => latest.current.checked,
      disabled: () => latest.current.disabled,
      invalid: () => latest.current.invalid,
      field: () => latest.current.field ?? undefined,
      onCheckedChange: (checked) => latest.current.onCheckedChange?.(checked),
    }),
  );
  return controller;
}
