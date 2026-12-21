import { FOCUSABLE_SELECTOR, focusableElements } from "@weiui/core";

/** The elements inside `container` that Tab stops at, in the order of the page (Core's). */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return focusableElements(container);
}

/** The first element inside `container` that Tab stops at. */
export function getFirstFocusable(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
}
