import {
  createInputOTPController,
  type FieldController,
  type InputOTPController,
  type OtpPattern,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseInputOTPOptions {
  /** The group's ID: what a form sends a person back to. Generated when absent. */
  id?: string;
  length?: number;
  defaultValue?: string;
  /** The value, when the owner holds it. */
  value?: string;
  pattern?: OtpPattern;
  groups?: readonly number[];
  disabled?: boolean;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  /**
   * Names the group of slots. @default its field's label, where it sits in a field that renders
   * one; else the strings table's `inputOTP.label`
   */
  label?: string;
  /** The field the code sits in: its label names the group, unless a `label` is given. */
  field?: FieldController | null;
}

/**
 * Core's one-time-code input, bound to the calling component: the component renders again when
 * the value or the focused slot changes, and the controller always reads the options of the latest
 * render.
 */
export function useInputOTP(options: UseInputOTPOptions): InputOTPController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("inputOTP");
  // The group is what its form sends a person back to: it has an ID, the consumer's or its own.
  const generatedId = useId("input-otp");
  const [controller] = useCoreController(() =>
    createInputOTPController({
      ...text,
      id: options.id ?? generatedId,
      length: () => latest.current.length ?? 6,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      pattern: () => latest.current.pattern,
      groups: () => latest.current.groups,
      disabled: () => latest.current.disabled,
      onValueChange: (value) => latest.current.onValueChange?.(value),
      onComplete: (value) => latest.current.onComplete?.(value),
      label: () => latest.current.label,
      field: () => latest.current.field,
    }),
  );
  return controller;
}
