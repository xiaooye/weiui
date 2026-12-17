/*
 * What only the page can do — listen to the whole document, move focus — bound to a component's
 * life. Every one of these runs after the component is on the page, never on the server.
 */
import {
  controlOf,
  focusFirst,
  type Layer,
  type LayerOptions,
  lockPageScroll,
  openLayer,
  pressedOutside,
  trapTabKey,
  type WeiUIEvent,
} from "@weiui/core";
import { onScopeDispose, watchPostEffect } from "vue";

type MaybeElement = HTMLElement | null | undefined;

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function focusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
}

/**
 * Keeps Tab and Shift+Tab among the focusable elements of `container`: a modal's keydown. A Tab
 * inside a modal nested in it is that modal's to keep.
 */
export function trapFocus(event: KeyboardEvent, container: MaybeElement): void {
  if (event.key !== "Tab" || !container || event.defaultPrevented) return;
  const owner =
    event.target instanceof Element ? event.target.closest('[aria-modal="true"]') : null;
  if (owner !== null && owner !== container) return;
  const targets = focusables(container);
  const active = targets.indexOf(document.activeElement as HTMLElement);
  trapTabKey(event, targets, active < 0 ? (event.shiftKey ? 0 : -1) : active);
}

/** While `active()` holds, once mounted, `start` runs; what it returns undoes it. */
export function whileActive(active: () => boolean, start: () => () => void): void {
  watchPostEffect((onCleanup) => {
    if (active()) onCleanup(start());
  });
}

/**
 * While `active()`, reports every press outside the elements `inside()` names to Core, which
 * decides whether it closes. Both kinds of press are heard (a page that prevents `pointerdown`
 * gets no `mousedown`); the `mousedown` that follows a `pointerdown` is the same press.
 */
export function useOutsidePress(
  inside: () => readonly MaybeElement[],
  target: { interactOutside(event?: WeiUIEvent): void },
  active: () => boolean,
): void {
  whileActive(active, () => {
    let pressed: EventTarget | null | undefined;
    const report = (event: Event) => {
      // A press on a modal's backdrop lands on the dialog itself, outside its box: outside.
      if (pressedOutside(event, inside())) target.interactOutside(event);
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
  });
}

/** How an overlay is shown: Core's `openLayer` options, its anchor found when not given. */
export interface OverlayLayerOptions extends LayerOptions {
  /** Placed against the control that names it (`aria-controls`, `aria-describedby`). */
  anchored?: boolean;
  /** Keeps the page behind from scrolling while it is open. */
  lockScroll?: boolean;
}

/** Shows `content` through Core's `openLayer`; what it returns takes it out again. */
function showLayer(content: HTMLElement, options: OverlayLayerOptions): () => void {
  const { anchored, lockScroll, ...layer } = options;
  const anchor = layer.anchor ?? (anchored ? controlOf(content) : null);
  const opened: Layer = openLayer(content, { ...layer, anchor });
  const unlock = lockScroll ? lockPageScroll(content.ownerDocument) : undefined;
  return () => {
    unlock?.();
    opened.close();
  };
}

/**
 * While `open()` and mounted, shows `content` as an overlay — in the top layer and anchored
 * where the browser can — for an overlay that moves no focus. One that does says so to
 * `useFocusMoves` (`layer`), which shows it between noting focus and moving it.
 */
export function useOverlayLayer(
  open: () => boolean,
  content: () => MaybeElement,
  options: () => OverlayLayerOptions,
): void {
  watchPostEffect((onCleanup) => {
    const element = content();
    if (open() && element) onCleanup(showLayer(element, options()));
  });
}

export interface FocusMoves {
  open: () => boolean;
  content: () => MaybeElement;
  /** Whether focus moves into the content as it opens: to its first focusable element. @default true */
  enter?: boolean;
  /** Where focus returns as it closes. @default where it was as it opened */
  back?: () => MaybeElement;
  /**
   * Return focus only when it went with the content — to the page itself, or still in it — and
   * not when a press or Tab has already taken it somewhere else.
   */
  onlyWhenLost?: boolean;
  /**
   * Shown as an overlay as well (see `useOverlayLayer`): after focus is noted, before it moves
   * in, as `showModal()` would move it otherwise.
   */
  layer?: () => OverlayLayerOptions;
}

/** Moves focus into an overlay as it opens, and back out as it closes. */
export function useFocusMoves(moves: FocusMoves): void {
  let was = false;
  let before: MaybeElement;
  let shown: MaybeElement;
  let hide: (() => void) | undefined;
  watchPostEffect(() => {
    const open = moves.open();
    const content = moves.content();
    if (open && content) shown = content;
    if (open === was) return;
    was = open;
    if (open) {
      before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (moves.layer && content) hide = showLayer(content, moves.layer());
      if (moves.enter !== false && content && !focusFirst(focusables(content))) content.focus();
      return;
    }
    hide?.();
    hide = undefined;
    const focused = document.activeElement;
    const lost = focused === null || focused === document.body || shown?.contains(focused) === true;
    const target = moves.back?.() ?? before;
    before = undefined;
    if (lost || !moves.onlyWhenLost) target?.focus();
  });
  onScopeDispose(() => hide?.());
}
