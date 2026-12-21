import { type ChoiceController, watchChoiceReset } from "@weiui/core";
import { type RefObject, useEffect } from "react";

/**
 * Keeps a checkbox or switch over a native input in step with a reset of the input's form, through
 * Core's `watchChoiceReset`: the controller's own state goes back to its default, and the input
 * with it; a state the owner holds stays as the owner has it. It follows the form the input
 * belongs to when it mounts. (React's own `onReset`, dispatched from its root, comes too late to
 * cancel what this hears.)
 */
export function useChoiceFormReset(
  controller: ChoiceController,
  inputRef: RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => watchChoiceReset(controller, inputRef.current), [controller, inputRef]);
}
