import type { WeiUIEvent } from "@weiui/core";

/**
 * The owner's `onEscapeKeyDown`, in the form Core asks it. The owner is handed a KeyboardEvent of
 * its own, as this prop always has been; preventing it keeps the content open. The key event
 * itself is then marked handled, so that a dialog this one is nested in leaves it alone too.
 */
export function askOnEscape(
  onEscapeKeyDown: ((event: KeyboardEvent) => void) | undefined,
): ((event: WeiUIEvent) => void) | undefined {
  if (onEscapeKeyDown === undefined) return undefined;
  return (event) => {
    const asked = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    onEscapeKeyDown(asked);
    if (asked.defaultPrevented) event.preventDefault?.();
  };
}
