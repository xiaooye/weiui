import type { WeiUIEvent } from "@weiui/core";

/**
 * Whether the owner lets its content close, as of an Escape: `onEscapeKeyDown` is handed a
 * KeyboardEvent of its own, and preventing it keeps the content open. Asked for the browser's
 * requests to close as well (Android's back).
 */
export function allowsEscape(
  onEscapeKeyDown: ((event: KeyboardEvent) => void) | undefined,
): boolean {
  if (onEscapeKeyDown === undefined) return true;
  const asked = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  onEscapeKeyDown(asked);
  return !asked.defaultPrevented;
}

/**
 * The owner's `onEscapeKeyDown`, in the form Core asks it. An Escape the owner refuses is marked
 * handled, so that a dialog this one is nested in leaves it alone too.
 */
export function askOnEscape(
  onEscapeKeyDown: ((event: KeyboardEvent) => void) | undefined,
): ((event: WeiUIEvent) => void) | undefined {
  if (onEscapeKeyDown === undefined) return undefined;
  return (event) => {
    if (!allowsEscape(onEscapeKeyDown)) event.preventDefault?.();
  };
}
