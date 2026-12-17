import type { ChoiceController } from "@weiui/core";
import { type RefObject, useEffect } from "react";

/**
 * Keeps a checkbox or switch over a native input in step with a reset of the input's form. The
 * controller renders the input's checked state, so the browser's own reset would not reach the
 * controller: the form's `reset` event puts the controller's own state back to its default, and
 * the input with it. A state the owner holds stays as the owner has it, input included.
 *
 * It follows the form the input belongs to when it mounts.
 */
export function useChoiceFormReset(
  controller: ChoiceController,
  inputRef: RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const onReset = (event: Event) => {
      const input = inputRef.current;
      // A listener before this one cancelled the reset: the form keeps its values, and so does
      // the choice. One that runs later (React's `onReset`, which React dispatches from its root)
      // comes too late to be seen here.
      if (!input || event.defaultPrevented) return;
      controller.reset();
      const checked = controller.isChecked();
      // The browser resets the input after this event, to its `checked` attribute. For a state the
      // controller holds, that is its default already; for one the owner holds, it is the owner's
      // first value, not its current one. So the attribute is set to what the choice shows, and the
      // reset lands there. The input is set directly too, in case the reset has happened already.
      if (input.defaultChecked !== checked) input.defaultChecked = checked;
      input.checked = checked;
      // A reset leaves the input's mixed state alone; the choice's may have changed.
      input.indeterminate = controller.isIndeterminate();
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [controller, inputRef]);
}
