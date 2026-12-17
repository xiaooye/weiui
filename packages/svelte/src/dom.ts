/*
 * What only the page can do — move focus, tell inside from outside — for the components whose
 * Core controller decides when, but leaves the DOM to the runtime. Called from effects only: none
 * of it runs on the server.
 */
import {
  controlOf,
  type LayerOptions,
  layerSupport,
  lockPageScroll,
  openLayer,
  pressedOutside,
  type WeiUIEvent,
} from "@weiui/core";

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

/**
 * Keeps Tab and Shift+Tab inside `container`, wrapping at either end. A Tab inside a modal nested
 * in it is that modal's to keep.
 */
export function trapTab(event: KeyboardEvent, container: HTMLElement): void {
  if (event.key !== "Tab" || event.defaultPrevented) return;
  const owner =
    event.target instanceof Element ? event.target.closest('[aria-modal="true"]') : null;
  if (owner !== null && owner !== container) return;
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
    // A press on a modal's backdrop lands on the dialog itself, outside its box: outside.
    if (pressedOutside(event, regions)) target.interactOutside(event);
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

/** How an overlay is shown: Core's `openLayer` options, its anchor found when not given. */
export interface OverlayLayerOptions extends LayerOptions {
  /** Placed against the control that names it (`aria-controls`, `aria-describedby`). */
  anchored?: boolean;
  /** Keeps the page behind from scrolling while it is open. */
  lockScroll?: boolean;
}

/**
 * Shows `content` as an overlay through Core's `openLayer` — in the top layer and anchored where
 * the browser can, measured where it cannot. Returns what takes it out again.
 */
export function showLayer(content: HTMLElement, options: OverlayLayerOptions = {}): () => void {
  const { anchored, lockScroll, ...layer } = options;
  const anchor = layer.anchor ?? (anchored ? controlOf(content) : null);
  const opened = openLayer(content, { ...layer, anchor });
  const unlock = lockScroll ? lockPageScroll(content.ownerDocument) : undefined;
  return () => {
    unlock?.();
    opened.close();
  };
}

/** Whether this page shows a modal `<dialog>` in the top layer (never on the server). */
export function modalInTopLayer(): boolean {
  return typeof document !== "undefined" && layerSupport(document).modal;
}
