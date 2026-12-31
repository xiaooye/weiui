import {
  createInputController,
  type FieldController,
  type InputController,
  type InputPurpose,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseInputOptions {
  type?: string;
  /**
   * What the input asks for, which picks the keyboard, the Enter key, autofill and correction
   * for it; by default the one its `type` implies. An attribute given directly still wins.
   */
  purpose?: InputPurpose;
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
  /** Enter was pressed in it: what it holds. */
  onEnter?: (value: string) => void;
  /** Escape was pressed in it: what it holds. */
  onEscape?: (value: string) => void;
}

/**
 * Core's input, bound to the calling component: the component renders again when what the
 * controller holds changes, and the controller always reads the options of the latest render.
 */
export function useInput(options: UseInputOptions): InputController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("input");
  const [controller] = useCoreController(() =>
    createInputController({
      ...text,
      type: () => latest.current.type,
      purpose: () => latest.current.purpose,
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
      get onEnter() {
        return latest.current.onEnter;
      },
      get onEscape() {
        return latest.current.onEscape;
      },
    }),
  );
  return controller;
}
