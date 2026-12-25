import type { WeiUIEvent } from "../dom";
import { listen } from "../listen";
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

/**
 * Keeps the option `activeId` names in view, once what `event` changed is rendered: focus stays on
 * the field or the trigger, so the browser scrolls nothing itself. Only the list scrolls, by the
 * least that shows the option, and never the page.
 */
export function revealActive(event: WeiUIEvent, activeId: () => string | undefined): void {
  const from = event.currentTarget as { ownerDocument?: Document | null } | null | undefined;
  const page = from?.ownerDocument;
  const view = page?.defaultView;
  if (page == null || typeof view?.requestAnimationFrame !== "function") return;
  view.requestAnimationFrame(() => {
    const id = activeId();
    const option = id === undefined ? null : page.getElementById(id);
    if (option === null) return;
    const own = `[data-wui-component="${option.getAttribute("data-wui-component")}"]`;
    // The list is the first box around the option that scrolls. What is past the component's own
    // parts — the page, a dialog its popup opened in — stays where it is.
    for (let list = option.parentElement; list?.closest(own); list = list.parentElement) {
      if (list.scrollHeight <= list.clientHeight) continue;
      const { overflowY, scrollPaddingTop } = view.getComputedStyle(list);
      if (!/auto|scroll/.test(overflowY)) continue;
      scrollToOption(list, option, Number.parseFloat(scrollPaddingTop) || 0);
      return;
    }
  });
}

/** `covered`: how much of the list's top a part that stays in place covers (a search field). */
function scrollToOption(list: HTMLElement, option: HTMLElement, covered: number): void {
  // At the first option, or the first that can be chosen, the list goes back to its very top: a
  // heading or a disabled option there comes back too.
  if (
    option === list.querySelector('[data-part="item"]') ||
    option === list.querySelector('[data-part="item"]:not([aria-disabled])')
  )
    list.scrollTop = 0;
  const box = list.getBoundingClientRect();
  // A list that is still opening may be drawn at a smaller scale.
  const scale = box.height / list.offsetHeight || 1;
  const start = box.top + (list.clientTop + covered) * scale;
  const end = box.top + (list.clientTop + list.clientHeight) * scale;
  const { top, bottom } = option.getBoundingClientRect();
  if (top < start) list.scrollTop -= (start - top) / scale;
  else if (bottom > end) list.scrollTop += (bottom - end) / scale;
}

/** What Core reads off a key event to know an input method is composing. */
interface CompositionFields {
  isComposing?: unknown;
  keyCode?: unknown;
  nativeEvent?: { isComposing?: unknown; keyCode?: unknown } | null;
}

/**
 * Whether a key event belongs to an input method's composition (D12): `isComposing`, or the
 * `keyCode` 229 a browser gives every key an input method takes — Safari's committing Enter too,
 * which comes after `compositionend` with `isComposing` false. A runtime's wrapped event is read
 * through its `nativeEvent` as well.
 */
export function isComposingKey(event: WeiUIEvent): boolean {
  const fields = event as WeiUIEvent & CompositionFields;
  return (
    fields.isComposing === true ||
    fields.keyCode === 229 ||
    fields.nativeEvent?.isComposing === true ||
    fields.nativeEvent?.keyCode === 229
  );
}

/**
 * Whether `event` is one of `keys`. While an input method is composing, its keys are its own —
 * Enter, Escape and the arrows among them — and none of them counts.
 */
export function keyIs(event: WeiUIEvent, ...keys: readonly string[]): boolean {
  return event.key !== undefined && keys.includes(event.key) && !isComposingKey(event);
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

/**
 * Tells `look` whether the page is out of sight (another tab, a locked phone): now, and as it
 * changes, until what it returns is called. Without a page, nothing is.
 */
export function watchHidden(look: (hidden: boolean) => void): () => void {
  const page = (globalThis as { document?: Document }).document;
  const tell = () => look(page?.visibilityState === "hidden");
  tell();
  return typeof page?.addEventListener === "function"
    ? listen(page, "visibilitychange", tell)
    : () => {};
}

/** The page's timers, standing still while the page is out of sight: only what was seen counts. */
export const visibleTimers: Scheduler = (callback, ms) => {
  let left = ms;
  let startedAt = 0;
  let cancel: (() => void) | undefined;
  const stop = () => {
    cancel?.();
    cancel = undefined;
  };
  const unwatch = watchHidden((hidden) => {
    if (!hidden && cancel === undefined) {
      startedAt = Date.now();
      cancel = pageTimers(() => {
        unwatch();
        callback();
      }, left);
    } else if (hidden && cancel !== undefined) {
      left -= Date.now() - startedAt;
      stop();
    }
  });
  return () => {
    unwatch();
    stop();
  };
};

export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** To a hundredth of a pixel. */
export const round = (length: number) => Math.round(length * 100) / 100;

/** Digits after the point, so that steps of 0.1 add up to 0.3 and not 0.30000000000000004. */
export function decimals(value: number): number {
  const match = /(?:\.(\d+))?(?:e-(\d+))?$/i.exec(String(value));
  return (match?.[1]?.length ?? 0) + Number(match?.[2] ?? 0);
}

export function roundTo(value: number, digits: number): number {
  return Number.isFinite(value) ? Number(value.toFixed(Math.min(digits, 100))) : value;
}

/** Whether two lists hold the same numbers, in the same order. */
export function sameNumbers(a: readonly number[], b: readonly number[] | undefined): boolean {
  return b !== undefined && a.length === b.length && a.every((value, at) => value === b[at]);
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
 * A press on something that can be dragged away (a toast) becomes a drag, and takes the pointer,
 * once it has moved this far, in pixels. A press that does not move stays a press: its click
 * reaches the button it was on, where a pointer taken at once would send the click to the element
 * that took it.
 */
export const DRAG_START_DISTANCE = 3;

/** The presses taken by the part they landed on, each as the browser's own event, and that part. */
const takenPresses = new WeakMap<object, unknown>();
const pressOf = (event: WeiUIEvent): object =>
  (event as WeiUIEvent & { nativeEvent?: object | null }).nativeEvent ?? event;

/** Takes a press for the part it is heard on: a drawer around it is not dragged by it. */
export function takePointer(event: WeiUIEvent): void {
  const press = pressOf(event);
  if (!takenPresses.has(press)) takenPresses.set(press, event.currentTarget);
}

/** Whether a part inside this one took the press (`takePointer`). */
export function pointerTaken(event: WeiUIEvent): boolean {
  return takenPresses.has(pressOf(event));
}

/** Whether what took the press is inside `element`: to ask later, when all around it have heard. */
export function pointerTakenIn(event: WeiUIEvent, element: Element): boolean {
  const part = takenPresses.get(pressOf(event)) as Node | null | undefined;
  return part != null && part !== element && element.contains(part);
}

/**
 * Whether the element a `lostpointercapture` is heard on lost the pointer itself. What a finger
 * presses holds it from the start, and loses it to an element around it that begins a drag: that
 * loss bubbles up to the very element that took it.
 */
export function lostPointer(event: WeiUIEvent): boolean {
  return event.target === undefined || event.target === event.currentTarget;
}

/** Keeps the pointer's moves coming to the element it pressed, wherever the pointer goes. */
export function capturePointer(event: WeiUIEvent): void {
  takePointer(event);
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

/** Whether a press on a link asks for more than going there: a new tab, a window, a download. */
export function asksForNewTab(event: WeiUIEvent): boolean {
  const button = "button" in event ? event.button : 0;
  return (
    isShortcut(event) ||
    ("shiftKey" in event && event.shiftKey === true) ||
    (typeof button === "number" && button > 0)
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
