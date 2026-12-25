/*
 * What Tab stops at inside an element. By itself, so that a component which only moves focus does
 * not bring all that an overlay needs.
 */
import { inToasts } from "./toast-host";

/** What can take focus by Tab: links, enabled form controls, and anything with a tab stop. */
export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/** Every element inside `container` that Tab stops at, in the order of the page. */
export function tabStops(container: Element): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      // A button out of the tab order (a calendar's other days, a roving group's other items), or
      // one hidden or inert, is no stop for Tab.
      element.getAttribute?.("tabindex") !== "-1" &&
      (typeof element.closest !== "function" || element.closest("[hidden], [inert]") === null),
  );
}

/**
 * The elements inside `container` that Tab stops at, in the order of the page. Not those of the
 * page's toasts, which an open modal holds: focus goes there by Tab or a press alone.
 */
export function focusableElements(container: Element | null | undefined): HTMLElement[] {
  if (container === null || container === undefined) return [];
  return tabStops(container).filter((element) => !inToasts(container, element));
}
