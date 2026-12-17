import { createInputController, type FieldController, type InputController } from "@weiui/core";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseInputOptions {
  type?: string;
  defaultValue?: string;
  /** The value, when the owner holds it. */
  value?: string;
  maxLength?: number;
  clearable?: boolean;
  showCount?: boolean;
  revealable?: boolean;
  /** The input's own ID, when its owner gave one. */
  id?: string;
  /** IDs of elements that describe the input, besides those of its field. */
  describedBy?: string;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /** The field the input sits in. */
  field?: FieldController | null;
  /** Called when the clear button is pressed: empty the page's input and tell its owner. */
  onClear?: () => void;
}

/**
 * Core's input, bound to the calling component: the component renders again when what the
 * controller holds changes, and the controller always reads the options of the latest render.
 */
export function useInput(options: UseInputOptions): InputController {
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createInputController({
      type: () => latest.current.type,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      maxLength: () => latest.current.maxLength,
      clearable: () => latest.current.clearable,
      showCount: () => latest.current.showCount,
      revealable: () => latest.current.revealable,
      id: () => latest.current.id,
      describedBy: () => latest.current.describedBy,
      invalid: () => latest.current.invalid,
      disabled: () => latest.current.disabled,
      readOnly: () => latest.current.readOnly,
      field: () => latest.current.field ?? undefined,
      onClear: () => latest.current.onClear?.(),
    }),
  );
  return controller;
}
