import {
  createTextareaController,
  type FieldController,
  type TextareaController,
} from "@weiui/core";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";

export interface UseTextareaOptions {
  defaultValue?: string;
  /** The value, when the owner holds it. */
  value?: string;
  maxLength?: number;
  autosize?: boolean;
  minRows?: number;
  maxRows?: number;
  /** The textarea's own ID, when its owner gave one. */
  id?: string;
  /** IDs of elements that describe the textarea, besides those of its field. */
  describedBy?: string;
  invalid?: boolean;
  disabled?: boolean;
  /** The field the textarea sits in. */
  field?: FieldController | null;
  /** Ctrl or ⌘ and Enter were pressed in it: what it holds. */
  onEnter?: (value: string) => void;
  /** Escape was pressed in it: what it holds. */
  onEscape?: (value: string) => void;
}

/**
 * Core's textarea, bound to the calling component: the component renders again when what the
 * controller holds changes, and the controller always reads the options of the latest render.
 */
export function useTextarea(options: UseTextareaOptions): TextareaController {
  const latest = useLatest(options);
  const text = useLocalizedOptions("textarea");
  const [controller] = useCoreController(() =>
    createTextareaController({
      ...text,
      defaultValue: options.defaultValue,
      value: () => latest.current.value,
      maxLength: () => latest.current.maxLength,
      autosize: () => latest.current.autosize,
      minRows: () => latest.current.minRows ?? 2,
      maxRows: () => latest.current.maxRows ?? 10,
      id: () => latest.current.id,
      describedBy: () => latest.current.describedBy,
      invalid: () => latest.current.invalid,
      disabled: () => latest.current.disabled,
      field: () => latest.current.field ?? undefined,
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
