import { trapFocus } from "@weiui/core";
import { type RefObject, useEffect } from "react";

/**
 * Keeps Tab and Shift+Tab among the focusable elements of the container while `active`, wrapping
 * at either end (Core's `trapFocus`). A Tab inside a modal nested in it is that modal's to keep.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!active || container === null) return;
    const keydown = (event: KeyboardEvent) => trapFocus(event, container);
    container.addEventListener("keydown", keydown);
    return () => container.removeEventListener("keydown", keydown);
  }, [containerRef, active]);
}
