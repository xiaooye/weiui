import { returnFocus } from "@weiui/core";
import { type RefObject, useEffect } from "react";

/**
 * Gives focus back to `target` when the popup closes while focus is in it — a day was picked, or
 * Escape pressed — instead of letting it fall to the page with the popup (Core's `returnFocus`).
 * Focus a press outside has taken somewhere else stays there.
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
      returnFocus(popup, target.current);
    };
  }, [open, content, target]);
}
