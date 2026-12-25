import { partSelector } from "./dom";
import { focusableElements } from "./focusable";
import { giveFocus } from "./presses";

export interface FocusTarget {
  disabled?: boolean;
  focus(options?: { preventScroll?: boolean }): void;
}

export interface FocusKeyEvent {
  key?: string;
  shiftKey?: boolean;
  preventDefault?(): void;
}

export function nextFocusIndex(
  current: number,
  count: number,
  direction: 1 | -1,
  loop = true,
): number {
  if (count <= 0) return -1;
  const next = current + direction;
  if (next >= 0 && next < count) return next;
  if (!loop) return Math.max(0, Math.min(count - 1, next));
  return direction === 1 ? 0 : count - 1;
}

/**
 * Focuses the first of `targets` that is not disabled: what is to have focus as something opens.
 * After a pointer's press it shows no focus ring. Returns whether there was one.
 */
export function focusFirst(targets: readonly FocusTarget[], preventScroll = true): boolean {
  const target = targets.find((entry) => !entry.disabled);
  if (!target) return false;
  giveFocus(target, { preventScroll });
  return true;
}

export function trapTabKey(
  event: FocusKeyEvent,
  targets: readonly FocusTarget[],
  activeIndex: number,
): number {
  if (event.key !== "Tab" || targets.length === 0) return activeIndex;
  event.preventDefault?.();
  const next = nextFocusIndex(activeIndex, targets.length, event.shiftKey ? -1 : 1, true);
  targets[next]?.focus({ preventScroll: true });
  return next;
}

export type FocusMove = "next" | "previous" | "first" | "last";

const FOCUS_MOVES: Readonly<Record<"horizontal" | "vertical", ReadonlyMap<string, FocusMove>>> = {
  vertical: new Map([
    ["ArrowDown", "next"],
    ["ArrowUp", "previous"],
    ["Home", "first"],
    ["End", "last"],
  ]),
  horizontal: new Map([
    ["ArrowRight", "next"],
    ["ArrowLeft", "previous"],
    ["Home", "first"],
    ["End", "last"],
  ]),
};

/** How `moveFocusByKey` walks its targets. */
export interface MoveFocusOptions {
  /**
   * The arrow keys that move focus: Left and Right, Up and Down, or all four (Right and Down step
   * forward, Left and Up back). @default "vertical"
   */
  orientation?: "horizontal" | "vertical" | "both";
  /** Whether a step past either end wraps around to the other end. @default true */
  loop?: boolean;
  /**
   * The writing direction the targets are laid out in. Right to left, ArrowLeft steps forward and
   * ArrowRight back, as the targets run that way; Up, Down, Home and End are unchanged.
   * @default "ltr"
   */
  direction?: "ltr" | "rtl";
}

/**
 * Arrow-key movement among sibling targets: accordion headers, tabs, toolbar buttons. It acts only
 * on an event that comes from one of `targets` — a key pressed anywhere else, in a text field
 * inside a panel for one, is not this list's to take. The list wraps around unless told not to.
 * `options` may be just the orientation. Returns the target it focused, or `undefined` when focus
 * did not move; when it did, the key's default action is prevented.
 */
export function moveFocusByKey<Target extends FocusTarget>(
  event: FocusKeyEvent & { target?: unknown },
  targets: readonly Target[],
  options: "horizontal" | "vertical" | MoveFocusOptions = "vertical",
): Target | undefined {
  const {
    orientation = "vertical",
    loop = true,
    direction = "ltr",
  } = typeof options === "string" ? { orientation: options } : options;
  const key = event.key;
  if (key === undefined) return undefined;
  const found =
    orientation === "both"
      ? (FOCUS_MOVES.vertical.get(key) ?? FOCUS_MOVES.horizontal.get(key))
      : FOCUS_MOVES[orientation].get(key);
  // Right to left, the horizontal arrows run the other way.
  const mirrored =
    found !== undefined && direction === "rtl" && (key === "ArrowLeft" || key === "ArrowRight");
  const move = mirrored ? (found === "next" ? "previous" : "next") : found;
  if (move === undefined) return undefined;
  const current = targets.indexOf(event.target as Target);
  if (current < 0) return undefined;
  const next =
    move === "first"
      ? 0
      : move === "last"
        ? targets.length - 1
        : nextFocusIndex(current, targets.length, move === "next" ? 1 : -1, loop);
  if (next === current) return undefined;
  const target = targets[next];
  if (target === undefined) return undefined;
  event.preventDefault?.();
  target.focus();
  return target;
}

/** `compareDocumentPosition`'s bits: the other element comes after, or before. */
const FOLLOWING = 4;
const PRECEDING = 2;

/**
 * The tab stop of the page beside `element`, outside it: the first after it, or else the last
 * before it (`null` when there is none). Where focus goes when `element` leaves the page holding
 * it — a chip removed by its own remove button —, found while `element` is still there.
 */
export function tabStopBeside(element: Element): HTMLElement | null {
  const page = element.ownerDocument?.body;
  if (page === null || page === undefined) return null;
  const stops = focusableElements(page).filter(
    (each) => each !== element && !element.contains(each),
  );
  const after = stops.find((each) => (element.compareDocumentPosition(each) & FOLLOWING) !== 0);
  if (after !== undefined) return after;
  const before = stops.filter((each) => (element.compareDocumentPosition(each) & PRECEDING) !== 0);
  return before[before.length - 1] ?? null;
}

/**
 * Moves focus out of `element`: to the page's first tab stop after it, or its last before it (a
 * conversation left with Ctrl+End or Ctrl+Home). Nothing happens when there is none.
 */
export function leaveElement(element: Element, direction: "before" | "after"): void {
  const page = element.ownerDocument?.body;
  if (page === null || page === undefined) return;
  const stops = focusableElements(page).filter(
    (each) => each !== element && !element.contains(each),
  );
  const target =
    direction === "after"
      ? stops.find((each) => (element.compareDocumentPosition(each) & FOLLOWING) !== 0)
      : stops.filter((each) => (element.compareDocumentPosition(each) & PRECEDING) !== 0).pop();
  target?.focus();
}

/**
 * Runs `remove`, which takes `element` off the page — a chip, by its own remove button — and, when
 * focus was in it, puts focus on the tab stop beside it (`tabStopBeside`) once it is gone, unless
 * focus went somewhere already. The runtime renders the removal before the next microtask.
 */
export function removeKeepingFocus(element: Element | null | undefined, remove: () => void): void {
  if (element === null || element === undefined) {
    remove();
    return;
  }
  const document = element.ownerDocument;
  const beside = element.contains(document.activeElement) ? tabStopBeside(element) : null;
  remove();
  if (beside === null) return;
  queueMicrotask(() => {
    const active = document.activeElement;
    if (!element.isConnected && (active === null || active === document.body)) beside.focus();
  });
}

/**
 * While held, watches whether focus is on `element`; the function it gives back stops watching
 * and, when focus was on `element` as it left the page (a Retry that worked and went), puts focus
 * on its closest ancestor matching `selector` (the message `article`), unless focus went somewhere
 * already. Call it as `element` mounts; call what it gives back as `element` goes — before or after
 * the runtime takes it off the page: the check waits a microtask.
 */
export function focusClosestOnRemoval(
  element: HTMLElement | null | undefined,
  selector: string,
): () => void {
  if (element === null || element === undefined) return () => {};
  const document = element.ownerDocument;
  const closest = element.parentElement?.closest<HTMLElement>(selector) ?? null;
  let focused = document.activeElement === element;
  const focus = () => {
    focused = true;
  };
  // Focus that leaves for nowhere — the element is going — still counts as on it.
  const blur = (event: FocusEvent) => {
    if (event.relatedTarget !== null) focused = false;
  };
  element.addEventListener("focus", focus);
  element.addEventListener("blur", blur);
  return () => {
    element.removeEventListener("focus", focus);
    element.removeEventListener("blur", blur);
    if (!focused || closest === null) return;
    queueMicrotask(() => {
      const active = document.activeElement;
      const lost = active === null || active === document.body;
      if (!element.isConnected && lost && closest.isConnected) closest.focus();
    });
  };
}

/**
 * Focuses the first element inside `root` that is `component`'s part `part` (`partSelector`): a
 * confirmation's Deny as it appears, its result once the choice is made. Nothing when there is none.
 */
export function focusPart(root: Element | null | undefined, component: string, part: string): void {
  root?.querySelector<HTMLElement>(partSelector(component, part))?.focus();
}
