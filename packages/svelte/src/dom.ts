/*
 * What only the page can do — move focus, tell inside from outside — for the components whose
 * Core controller decides when, but leaves the DOM to the runtime. Called from effects only: none
 * of it runs on the server.
 */
import type { WeiUIEvent } from "@weiui/core";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

export function focusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
}

/** Keeps Tab and Shift+Tab inside `container`, wrapping at either end. */
export function trapTab(event: KeyboardEvent, container: HTMLElement): void {
  if (event.key !== "Tab") return;
  const all = focusables(container);
  const first = all[0];
  const last = all[all.length - 1];
  if (first === undefined || last === undefined) return;
  const active = container.ownerDocument.activeElement;
  if (event.shiftKey ? active === first : active === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/** What a press outside is reported to: a Core controller, which decides whether it closes. */
export interface OutsidePressTarget {
  interactOutside(event?: WeiUIEvent): void;
}

/**
 * Reports to `target` each press on the page outside `inside` — the content first, then the
 * component's own parts beside it that a press on is not outside either. Both kinds of press are
 * heard (a page that prevents `pointerdown` gets no `mousedown`); the `mousedown` that follows a
 * `pointerdown` on the same element is the same press, reported once. Returns what stops it.
 */
export function watchOutsidePress(
  inside: () => readonly (HTMLElement | null | undefined)[],
  target: OutsidePressTarget,
): () => void {
  let pressed: EventTarget | null | undefined;
  const report = (event: Event) => {
    const regions = inside();
    if (!regions[0]) return;
    const at = event.target;
    if (at instanceof Node && regions.some((region) => region?.contains(at))) return;
    target.interactOutside(event);
  };
  const pointerDown = (event: Event) => {
    pressed = event.target;
    report(event);
  };
  const mouseDown = (event: Event) => {
    const same = pressed !== undefined && pressed === event.target;
    pressed = undefined;
    if (!same) report(event);
  };
  document.addEventListener("pointerdown", pointerDown);
  document.addEventListener("mousedown", mouseDown);
  return () => {
    document.removeEventListener("pointerdown", pointerDown);
    document.removeEventListener("mousedown", mouseDown);
  };
}

/**
 * Gives focus back to `to` once a popup has closed with focus in it (or on the page it fell to),
 * and leaves alone focus a press outside has put somewhere else.
 */
export function returnFocus(popup: HTMLElement | undefined, to: HTMLElement | undefined): void {
  const focused = document.activeElement;
  if (focused === null || focused === document.body || popup?.contains(focused)) to?.focus();
}
