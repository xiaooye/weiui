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

export function focusFirst(targets: readonly FocusTarget[], preventScroll = true): boolean {
  const target = targets.find((entry) => !entry.disabled);
  if (!target) return false;
  target.focus({ preventScroll });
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

/**
 * Arrow-key movement among sibling targets: accordion headers, tabs, toolbar buttons. It acts only
 * on an event that comes from one of `targets` — a key pressed anywhere else, in a text field
 * inside a panel for one, is not this list's to take. The list wraps around. Returns whether focus
 * moved; when it did, the key's default action is prevented.
 */
export function moveFocusByKey(
  event: FocusKeyEvent & { target?: unknown },
  targets: readonly FocusTarget[],
  orientation: "horizontal" | "vertical" = "vertical",
): boolean {
  const move = event.key === undefined ? undefined : FOCUS_MOVES[orientation].get(event.key);
  if (move === undefined) return false;
  const current = targets.indexOf(event.target as FocusTarget);
  if (current < 0) return false;
  const next =
    move === "first"
      ? 0
      : move === "last"
        ? targets.length - 1
        : nextFocusIndex(current, targets.length, move === "next" ? 1 : -1);
  if (next === current) return false;
  event.preventDefault?.();
  targets[next]?.focus();
  return true;
}
