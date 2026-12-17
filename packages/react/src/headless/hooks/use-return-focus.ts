import { type RefObject, useEffect } from "react";

/**
 * Gives focus back to `target` when the popup closes while focus is in it — a day was picked, or
 * Escape pressed — instead of letting it fall to the page with the popup. Focus a press outside
 * has taken somewhere else stays there.
 */
export function useReturnFocus(
  open: boolean,
  content: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const popup = content.current;
    if (!open || popup === null) return;
    return () => {
      const focused = document.activeElement;
      // The popup is gone by now: focus that was in it is on the page itself, or still on the
      // detached element, depending on the browser.
      if (focused === null || focused === document.body || popup.contains(focused))
        target.current?.focus();
    };
  }, [open, content, target]);
}
