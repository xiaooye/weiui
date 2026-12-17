import { createInputOTPController, type InputOTPController, type OtpPattern } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseInputOTPOptions {
  length?: number;
  defaultValue?: string;
  /** The value, when the owner holds it. */
  value?: string;
  pattern?: OtpPattern;
  groups?: number[];
  disabled?: boolean;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}

/**
 * Core's one-time-code input, bound to the calling component: the component renders again when
 * the value or the focused slot changes, and the controller always reads the options of the latest
 * render.
 */
export function useInputOTP(options: UseInputOTPOptions): InputOTPController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createInputOTPController({
      length: () => latest.current.length ?? 6,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      pattern: () => latest.current.pattern,
      groups: () => latest.current.groups,
      disabled: () => latest.current.disabled,
      onValueChange: (value) => latest.current.onValueChange?.(value),
      onComplete: (value) => latest.current.onComplete?.(value),
    }),
  );
  return controller;
}
