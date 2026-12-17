import { type RefObject, useEffect } from "react";
import { getFocusableElements } from "../utils/focus";

/**
 * Keeps Tab and Shift+Tab among the focusable elements of the container while `active`, wrapping
 * at either end. A Tab inside a modal nested in it is that modal's to keep, not this one's.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || event.defaultPrevented || container === null) return;
      const owner =
        event.target instanceof Element ? event.target.closest('[aria-modal="true"]') : null;
      if (owner !== null && owner !== container) return;
      const focusable = getFocusableElements(container);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (first === undefined || last === undefined) return;
      const active = document.activeElement;
      if (event.shiftKey ? active === first : active === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }

    container.addEventListener("keydown", handleKeyDown);
    return () => container.removeEventListener("keydown", handleKeyDown);
  }, [containerRef, active]);
}
