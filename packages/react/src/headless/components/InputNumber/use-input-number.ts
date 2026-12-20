import { createInputNumberController, type InputNumberController } from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";

export interface UseInputNumberOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The root's ID. Generated when absent. */
  id?: string;
  /** @default -Infinity */
  min?: number;
  /** @default Infinity */
  max?: number;
  /** @default 1 */
  step?: number;
  /** The number at first, when the control holds it itself. @default 0 */
  defaultValue?: number;
  /** The number, when the owner holds it. */
  value?: number;
  /** Called with the number an interaction asks for, kept within bounds. */
  onValueChange?: (value: number) => void;
  disabled?: boolean;
  /** @default "en-US" */
  locale?: string;
  /** `Intl.NumberFormat`'s options for the number shown. */
  formatOptions?: Intl.NumberFormatOptions;
  /** The words for a number, for `aria-valuetext`. */
  formatValueText?: (value: number) => string;
  /**
   * Names the spin button; `null` when a `<label>` for its input names it.
   * @default the strings table's `inputNumber.label`
   */
  label?: string | null;
  /** The IDs of the elements that name the spin button, instead of `label`. */
  labelledBy?: string;
  /** The IDs of the elements that describe the spin button. */
  describedBy?: string;
  /** The input's ID, for a `<label>` to name it by. */
  inputId?: string;
}

/**
 * Core's number input, bound to the calling component: the component renders again when the number
 * or the text being typed changes, and the controller always reads the options of the latest
 * render.
 */
export function useInputNumber(options: UseInputNumberOptions): InputNumberController {
  const generatedId = useId("input-number");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("InputNumber", options, [["value", "onValueChange"]]);
  const text = useLocalizedOptions("inputNumber", options.locale);
  const [controller] = useCoreController(() =>
    createInputNumberController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      min: () => latest.current.min ?? -Infinity,
      max: () => latest.current.max ?? Infinity,
      step: () => latest.current.step ?? 1,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.(next),
      disabled: () => latest.current.disabled ?? false,
      formatOptions: () => latest.current.formatOptions,
      formatValueText: (value) => latest.current.formatValueText?.(value),
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      describedBy: () => latest.current.describedBy,
      inputId: () => latest.current.inputId,
    }),
  );
  return controller;
}
