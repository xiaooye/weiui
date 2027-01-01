/*
 * What only the page can do for a component — keep a DOM property in step, move focus as an
 * overlay opens and closes, act on a native input — bound to the component's life. Each is a thin
 * binding of Core's page functions; every one runs after the component is on the page, never on
 * the server.
 */
import {
  focusableElements,
  focusFirst,
  focusOrigin,
  notePresses,
  originOf,
  partSelector,
  returnFocus,
} from "@weiui/core";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";

type Ref = RefObject<HTMLElement | null>;

/**
 * Keeps DOM properties of an element in step with what `properties` says — after every render
 * that changes them, and after each `change` the browser makes on its own (a native checkbox
 * toggles itself, even where the owner holds its state and keeps it).
 */
export function useDomProperties(element: Ref, properties: Readonly<Record<string, unknown>>) {
  const latest = useRef(properties);
  latest.current = properties;
  // After each render: the properties may have changed with it.
  useLayoutEffect(() => writeProperties(element.current, latest.current));
  useEffect(() => {
    const target = element.current;
    if (target === null) return;
    // After the change's own handlers, and the render they cause, have run.
    const changed = () => queueMicrotask(() => writeProperties(element.current, latest.current));
    target.addEventListener("change", changed);
    return () => target.removeEventListener("change", changed);
  }, [element]);
}

function writeProperties(
  element: HTMLElement | null,
  properties: Readonly<Record<string, unknown>>,
) {
  const target = element as (HTMLElement & Record<string, unknown>) | null;
  if (target === null) return;
  for (const [name, value] of Object.entries(properties))
    if (value !== undefined && target[name] !== value) target[name] = value;
}

/**
 * While `active`, each scroll of anything `content` is not in goes to `scrolled` (a popover's
 * `scrollOutside`: its anchor's position goes stale). Scroll events do not bubble: a capturing
 * listener hears every scroller's. (Added 2026-12-17.)
 */
export function useScrollOutside(content: Ref, scrolled: () => void, active: boolean): void {
  const latest = useRef(scrolled);
  latest.current = scrolled;
  useEffect(() => {
    if (!active) return;
    const heard = (event: Event) => {
      if (event.target instanceof Node && content.current?.contains(event.target)) return;
      latest.current();
    };
    document.addEventListener("scroll", heard, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", heard, { capture: true });
  }, [content, active]);
}

/**
 * Runs `run` once on the page and again each time `value` changes (a blueprint effect that
 * `follows`); what `run` gives back, a function, undoes it before the next run and on unmount.
 * (Added 2026-12-17.)
 */
export function useFollowing(value: unknown, run: () => unknown): void {
  const [followed, again] = useFollowed(value, run);
  useEffect(() => {
    void followed;
    return again();
  }, [followed, again]);
}

/**
 * `useFollowing` before the page is painted (a blueprint effect that says `beforePaint`): `run`
 * measures the page, or moves something on it.
 */
export function useFollowingBeforePaint(value: unknown, run: () => unknown): void {
  const [followed, again] = useFollowed(value, run);
  useLayoutEffect(() => {
    void followed;
    return again();
  }, [followed, again]);
}

/** `value` as it was when it last changed, and what does the latest `run`. */
function useFollowed(
  value: unknown,
  run: () => unknown,
): readonly [followed: unknown, again: () => (() => void) | undefined] {
  const latest = useRef(run);
  latest.current = run;
  // A list (`follows: list(a, b)`) is a new array each render: it changes only when an entry does
  // (by `Object.is`), else the effect would run after every render.
  const followed = useRef(value);
  if (!sameEntries(followed.current, value)) followed.current = value;
  const again = useCallback(() => {
    const release = latest.current();
    return typeof release === "function" ? (release as () => void) : undefined;
  }, []);
  return [followed.current, again];
}

/** Whether two values are one, or two lists of the same entries. */
function sameEntries(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((entry, at) => Object.is(entry, b[at]));
}

/**
 * Tells Core values it cannot read itself (a blueprint's `syncs`): `sync` runs once on the page and
 * again each time one of `values` changes (by `Object.is`); what it gives back, a function, undoes
 * it before the next run and on unmount. (Added 2026-12-17.)
 */
export function useSync(values: readonly unknown[], sync: () => unknown): void {
  const latest = useRef(sync);
  latest.current = sync;
  const last = useRef<readonly unknown[] | null>(null);
  const version = useRef(0);
  const known = last.current;
  if (
    known === null ||
    known.length !== values.length ||
    values.some((value, at) => !Object.is(value, known[at]))
  ) {
    last.current = values;
    version.current += 1;
  }
  const at = version.current;
  useEffect(() => {
    void at;
    const release = latest.current();
    return typeof release === "function" ? (release as () => void) : undefined;
  }, [at]);
}

export interface FocusMoves {
  /** Whether focus moves into the content as it opens: to its first focusable element. @default true */
  enter?: boolean;
  /** Where focus returns as it closes. @default where it was as it opened */
  back?: Ref | undefined;
  /**
   * Return focus only when it went with the content — to the page itself, or still in it — and
   * not when a press or Tab has already taken it somewhere else (Core's `returnFocus`).
   */
  onlyWhenLost?: boolean;
  /** Asked before focus moves in, with a cancelable event: `preventDefault()` keeps focus where it is. */
  askEnter?: (event: Event) => void;
  /** Asked before focus moves back, with a cancelable event: `preventDefault()` leaves it alone. */
  askBack?: (event: Event) => void;
}

/**
 * Moves focus into an overlay as it opens (Core's `focusFirst`, else the content itself), and
 * back out as it closes. Runs after the overlay is shown (`useOverlayLayer`, before paint).
 */
export function useFocusMoves(open: boolean, content: Ref, moves: FocusMoves = {}): void {
  const before = useRef<HTMLElement | null>(null);
  const shown = useRef<HTMLElement | null>(null);
  /** Whether it has opened since focus last went back. */
  const opened = useRef(false);
  const latest = useRef(moves);
  latest.current = moves;
  // The press that opens it comes before it opens: heard from the start (Core's `notePresses`).
  useEffect(() => notePresses(), []);
  // Noted before paint, as the overlay opens: what has focus is still where it was (and where
  // nothing has, the trigger: Core's `focusOrigin`).
  useLayoutEffect(() => {
    if (!open) return;
    before.current = focusOrigin(content.current);
  }, [open, content]);
  useEffect(() => {
    const { enter, back, onlyWhenLost, askEnter, askBack } = latest.current;
    /** Whether the consumer lets focus move: it refuses with `preventDefault()`. */
    const allowed = (ask: ((event: Event) => void) | undefined, type: string) => {
      if (ask === undefined) return true;
      const event = new Event(type, { cancelable: true });
      ask(event);
      return !event.defaultPrevented;
    };
    if (open) {
      const element = content.current;
      shown.current = element;
      opened.current = true;
      if (enter === false || element === null || !allowed(askEnter, "openautofocus")) return;
      focusFirst([...focusableElements(element), element]);
      return;
    }
    // Focus goes back only from an overlay that was open: not as a closed one first renders.
    if (!opened.current) return;
    opened.current = false;
    const target = back?.current ?? before.current;
    before.current = null;
    if (target === null || !allowed(askBack, "closeautofocus")) return;
    // Core decides, also whether a press outside has taken focus elsewhere for good.
    returnFocus(shown.current, target, onlyWhenLost === true);
  }, [open, content]);
}

/**
 * While `open`, focus follows the highlighted item of `component` in `content`: to the item Core
 * marks `data-highlighted` as `highlighted` (its index) changes, or to the content itself while
 * none is (-1).
 */
export function useFocusFollowsHighlight(
  open: boolean,
  content: Ref,
  component: string,
  highlighted: number,
): void {
  useEffect(() => {
    const element = content.current;
    if (!open || element === null) return;
    const item =
      highlighted < 0
        ? null
        : element.querySelector<HTMLElement>(
            `${partSelector(component, "item")}[data-highlighted]`,
          );
    focusFirst([item ?? element], false);
  }, [open, content, component, highlighted]);
}

/**
 * A keydown listener: Tab leaves as if from `from` (the trigger), not from what is about to go.
 * Without one, from what had focus as the content opened.
 */
export function tabFrom(
  from: Ref | undefined,
): (event: { key: string; currentTarget?: unknown }) => void {
  return (event) => {
    if (event.key !== "Tab") return;
    (from ? from.current : originOf(event.currentTarget as Element | null))?.focus();
    // The content goes as the menu closes; until it is gone, the browser's Tab would go into it from
    // the trigger (Firefox takes an open popover's content to follow the button it opened from).
    // Out of reach for this Tab only: a runtime that keeps it on the page has it back by the next
    // frame.
    const content = event.currentTarget;
    if (!(content instanceof HTMLElement)) return;
    content.inert = true;
    requestAnimationFrame(() => {
      content.inert = false;
    });
  };
}

/** What the page reads of an element for its controller (a blueprint's `measure`). */
export interface Readings {
  /** The height its content needs, read with its own height released. */
  contentHeight: { scrollHeight: number; lineHeight: number; paddingY: number; borderY: number };
  overflow: { scrollWidth: number; clientWidth: number };
  scroll: { scrollTop: number; scrollHeight: number; clientHeight: number };
}

const px = (value: string) => Number.parseFloat(value) || 0;

function read<Kind extends keyof Readings>(element: HTMLElement, kind: Kind): Readings[Kind] {
  if (kind === "overflow")
    return { scrollWidth: element.scrollWidth, clientWidth: element.clientWidth } as Readings[Kind];
  if (kind === "scroll")
    return {
      scrollTop: element.scrollTop,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
    } as Readings[Kind];
  const style = getComputedStyle(element);
  const height = element.style.height;
  element.style.height = "auto";
  const reading = {
    scrollHeight: element.scrollHeight,
    lineHeight: px(style.lineHeight) || 20,
    paddingY: px(style.paddingTop) + px(style.paddingBottom),
    borderY: px(style.borderTopWidth) + px(style.borderBottomWidth),
  };
  element.style.height = height;
  return reading as Readings[Kind];
}

export interface MeasureOptions<Kind extends keyof Readings, Answer> {
  /** The controller method the reading goes to. */
  into: (reading: Readings[Kind]) => Answer;
  /** Measured only while this holds. @default true */
  while?: boolean;
  /** Measured again as the element's box changes. */
  resize?: boolean;
  /** The style written onto the element from the answer; `undefined` removes a property. */
  style?: (measured: Answer) => Readonly<Record<string, string | number | undefined>>;
}

/**
 * Measures `element` after every render (and, with `resize`, as its box changes) while `while`
 * holds, hands the reading to the controller (`into`), and writes the style its answer gives
 * onto the element (a blueprint's `measure`: a textarea that grows). (Added 2026-12-17.)
 */
export function useMeasure<Kind extends keyof Readings, Answer>(
  element: Ref,
  kind: Kind,
  options: MeasureOptions<Kind, Answer>,
): void {
  const latest = useRef(options);
  latest.current = options;
  const measure = useRef(() => {
    const target = element.current;
    const { into, style } = latest.current;
    if (target === null || latest.current.while === false) return;
    const answer = into(read(target, kind));
    for (const [name, value] of Object.entries(style?.(answer) ?? {}))
      if (value === undefined) target.style.removeProperty(name);
      else target.style.setProperty(name, String(value));
  }).current;
  // After every render: whatever changed the content has been rendered by then.
  useLayoutEffect(measure);
  const resize = options.resize === true;
  useEffect(() => {
    const target = element.current;
    if (!resize || target === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [element, resize, measure]);
}

/**
 * Empties a native text input as a typed deletion would: its value, through the value setter
 * React listens to, then its `input` and `change` events, which its owner and Core hear; then
 * focus goes back in it.
 */
export function clearInput(element: Element | null | undefined): void {
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) return;
  const prototype = Object.getPrototypeOf(element) as HTMLInputElement;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, "");
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  element.focus();
}

/**
 * After each render in which `when` holds, `apply` moves focus (a blueprint's `focus.apply`): a
 * calendar's key may move focus into a month that was not on the page yet, and Core moves it
 * there once it is (`applyFocus`).
 */
export function useFocusApply(when: unknown, apply: () => void): void {
  const latest = useRef(apply);
  latest.current = apply;
  useEffect(() => {
    if (when) latest.current();
  });
}

/**
 * Once the page has rendered what this change caused, focus goes to `target`: an element, or the
 * ID of one; nothing for nothing, or for an element not on the page. React renders what an event
 * changed before the next frame: an element already on the page takes focus at once, and an ID not
 * on the page yet is looked for again in the next frame.
 */
export function focusAfterRender(target: Element | string | null | undefined): void {
  const find = () =>
    typeof target === "string"
      ? typeof document === "undefined"
        ? null
        : document.getElementById(target)
      : target;
  const focus = (element: Element | null | undefined) => {
    if (!(element instanceof HTMLElement) || !element.isConnected) return false;
    element.focus();
    return true;
  };
  if (focus(find()) || typeof target !== "string" || typeof requestAnimationFrame !== "function")
    return;
  requestAnimationFrame(() => focus(find()));
}

/** Opens the file chooser of a native file input: its activation, as a click on it is. */
export function openFilePicker(element: Element | null | undefined): void {
  if (element instanceof HTMLInputElement && element.type === "file") element.click();
}
