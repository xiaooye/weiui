import type { WeiUIEvent } from "../dom";
import type { WeiStore } from "../store";

export interface Controller<State> {
  getState(): Readonly<State>;
  subscribe(listener: (state: Readonly<State>) => void): () => void;
}

/** An option given once, or as an accessor for an owner whose answer can change. */
export type Live<Value> = Value | (() => Value);

/** Read a `Live` option now. (A value that is itself a function must come wrapped in an accessor.) */
export function live<Value>(option: Live<Value>): Value {
  return typeof option === "function" ? (option as () => Value)() : option;
}

export function baseController<State>(store: WeiStore<State>): Controller<State> {
  return { getState: store.getState, subscribe: store.subscribe };
}
export function prevent(event: WeiUIEvent): void {
  event.preventDefault?.();
}
/**
 * Gives the pressed element (`event.currentTarget`) focus where the browser's press gave it none:
 * Safari focuses no button a pointer presses. For a trigger whose open popup takes its keys from
 * it — the arrows, Escape — and has none to hear while focus is on the page.
 */
export function focusPressed(event: WeiUIEvent): void {
  const pressed = event.currentTarget as {
    focus?: () => void;
    ownerDocument?: { activeElement?: unknown };
  } | null;
  const page = pressed?.ownerDocument;
  if (page !== undefined && page !== null && page.activeElement !== pressed) pressed?.focus?.();
}
export function keyIs(event: WeiUIEvent, ...keys: readonly string[]): boolean {
  return event.key !== undefined && keys.includes(event.key);
}

/*
 * The small things more than one controller needs. A controller written before these were gathered
 * here may still carry its own copy: when that module is next reworked, it imports from here.
 */

/**
 * Whether the owner, asked about `event`, said no by calling `preventDefault()` on it. An event
 * that arrived already prevented is not a no from this owner.
 */
export function ownerPrevented(
  event: WeiUIEvent,
  ask: ((event: WeiUIEvent) => void) | undefined,
): boolean {
  if (ask === undefined) return false;
  const before = event.defaultPrevented === true;
  ask(event);
  return !before && event.defaultPrevented === true;
}

/**
 * Space-separated ID lists joined into one, in order, each ID once. Nothing to name gives
 * `undefined`, so no empty attribute is written.
 */
export function joinIds(...lists: readonly (string | undefined)[]): string | undefined {
  const ids = new Set(lists.flatMap((list) => list?.split(/\s+/) ?? []));
  ids.delete("");
  return ids.size > 0 ? [...ids].join(" ") : undefined;
}

/**
 * How a controller waits: run `callback` after `ms`, and return the way to call it off. A runtime
 * or a test may bring its own.
 */
export type Scheduler = (callback: () => void, ms: number) => () => void;

/** The page's timers, looked up when they are needed: never at import, and a faked clock counts. */
export const pageTimers: Scheduler = (callback, ms) => {
  const timer = setTimeout(callback, ms);
  return () => clearTimeout(timer);
};

export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** Digits after the point, so that steps of 0.1 add up to 0.3 and not 0.30000000000000004. */
export function decimals(value: number): number {
  const match = /(?:\.(\d+))?(?:e-(\d+))?$/i.exec(String(value));
  return (match?.[1]?.length ?? 0) + Number(match?.[2] ?? 0);
}

export function roundTo(value: number, digits: number): number {
  return Number.isFinite(value) ? Number(value.toFixed(Math.min(digits, 100))) : value;
}

/** A point on the page, in client coordinates. */
export interface Point {
  x: number;
  y: number;
}

/** A box on the page, in the same coordinates: what `getBoundingClientRect()` gives. */
export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** What Core reads off a pointer event, structurally: it names no DOM type. */
interface PointerFields {
  clientX?: unknown;
  clientY?: unknown;
  pointerId?: unknown;
}

/** Where the pointer is, or `undefined` for an event that carries no position. */
export function pointOf(event: WeiUIEvent): Point | undefined {
  const { clientX, clientY } = event as WeiUIEvent & PointerFields;
  return typeof clientX === "number" && typeof clientY === "number"
    ? { x: clientX, y: clientY }
    : undefined;
}

/**
 * A press on something that can be dragged away (a drawer, a toast) becomes a drag, and takes the
 * pointer, once it has moved this far, in pixels. A press that does not move stays a press: its
 * click reaches the button it was on, where a pointer taken at once would send the click to the
 * element that took it.
 */
export const DRAG_START_DISTANCE = 3;

/** Keeps the pointer's moves coming to the element it pressed, wherever the pointer goes. */
export function capturePointer(event: WeiUIEvent): void {
  const { currentTarget, pointerId } = event as WeiUIEvent & PointerFields;
  const target = currentTarget as
    | Partial<{ setPointerCapture(pointerId: number): void }>
    | null
    | undefined;
  // Not every environment can capture a pointer (a test DOM, for one): dragging still works
  // while the pointer stays over the element.
  if (typeof pointerId !== "number" || typeof target?.setPointerCapture !== "function") return;
  try {
    target.setPointerCapture(pointerId);
  } catch {
    // A pointer that is no longer down cannot be captured: the drag goes on regardless.
  }
}

/** Lets go of a pointer `capturePointer` held. Not every environment can, nor need it. */
export function releasePointer(element: unknown, pointerId: unknown): void {
  const target = element as Partial<{ releasePointerCapture(id: number): void }> | null;
  if (typeof pointerId !== "number" || typeof target?.releasePointerCapture !== "function") return;
  try {
    target.releasePointerCapture(pointerId);
  } catch {
    // A pointer that was never captured cannot be released, and need not be.
  }
}

/** Keeps an event from reaching the parts around its element. */
export function stopPropagation(event: unknown): void {
  const stop = (event as { stopPropagation?: unknown } | null | undefined)?.stopPropagation;
  if (typeof stop === "function") stop.call(event);
}

/** Whether focus moving to `next` stays inside `element`. */
export function holdsFocus(element: unknown, next: unknown): boolean {
  const contains = (element as { contains?: unknown } | null)?.contains;
  return next != null && typeof contains === "function" && contains.call(element, next) === true;
}

/** The text a field holds — a text input, a select, a range — read from the field itself. */
export function fieldValue(target: unknown): string | undefined {
  return typeof target === "object" &&
    target !== null &&
    "value" in target &&
    typeof target.value === "string"
    ? target.value
    : undefined;
}

/**
 * Writes `patch` over the store's state, shallowly, and only when one of its keys says something
 * new: an update that changes nothing tells no subscriber.
 */
export function updateStore<State extends object>(
  store: WeiStore<State>,
  patch: Partial<State>,
): void {
  const state = store.getState();
  const changed = (Object.keys(patch) as (keyof State)[]).some((key) => patch[key] !== state[key]);
  if (changed) store.setState({ ...state, ...patch });
}

/** Whether two dates fall on the same calendar day; no date is the same day only as no date. */
/** Orders days, whatever their time of day: negative, zero or positive, as `a` is before, on or after `b`. */
export function compareDays(a: Date, b: Date): number {
  // Each year spans 512 numbers and each month 32: more than any month and day can count up to.
  const ordinal = (date: Date) => date.getFullYear() * 512 + date.getMonth() * 32 + date.getDate();
  return ordinal(a) - ordinal(b);
}

export function isSameDay(a: Date | null, b: Date | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Something the keyboard handling can click, to do what a press on it would. */
export function canClick(value: unknown): value is { click(): void } {
  return (
    typeof value === "object" &&
    value !== null &&
    "click" in value &&
    typeof value.click === "function"
  );
}

/** The text an element shows, or `undefined` for something that is not an element. */
export function textOf(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("textContent" in value)) return undefined;
  return typeof value.textContent === "string" ? value.textContent : undefined;
}

/** A key pressed with Ctrl, Meta or Alt is a shortcut, not a letter typed. */
export function isShortcut(event: WeiUIEvent): boolean {
  return (
    ("ctrlKey" in event && event.ctrlKey === true) ||
    ("metaKey" in event && event.metaKey === true) ||
    ("altKey" in event && event.altKey === true)
  );
}

/** When the event happened: the event says so in a page; elsewhere, the clock does. */
export function timeOf(event: WeiUIEvent): number {
  const stamp = "timeStamp" in event ? event.timeStamp : undefined;
  return typeof stamp === "number" ? stamp : Date.now();
}

/**
 * The item a typed search lands on, or -1. `labels` are lower case, `undefined` for an item that
 * cannot be chosen. A single letter — or one letter typed again and again — moves on from the
 * current item, so that typing it once more reaches the next item that starts with it; a longer
 * search may stay where it is.
 */
export function findLabel(
  labels: readonly (string | undefined)[],
  search: string,
  current: number,
): number {
  const first = search.charAt(0);
  const query = search.split("").every((character) => character === first) ? first : search;
  const count = labels.length;
  const skip = query.length === 1 || current < 0 ? 1 : 0;
  for (let offset = skip; offset < count + skip; offset += 1) {
    const index = (current + offset + count) % count;
    if (labels[index]?.startsWith(query)) return index;
  }
  return -1;
}
