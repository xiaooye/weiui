/*
 * What every runtime does on the page around an open overlay, written once: the focusable
 * elements of a container and Tab kept among them, focus given back as a popup closes, the stack
 * of open overlays (which of them is the topmost, which one another opened inside), presses
 * outside an overlay told to its owner, a form's reset heard, a listbox's options read in the
 * order of the page, and an element's box and writing direction.
 *
 * Each runs with elements already on the page, from a runtime's effect or event handler: nothing
 * here touches the page at import, and every listener it adds is taken off by what it returns.
 */

import type { CollectionItem } from "./collection";
import { controlOf, pressedOutside } from "./layer";
import { listen } from "./listen";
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
function tabStops(container: Element): HTMLElement[] {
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

/** A key event, as far as `trapFocus` reads it. */
export interface TabKeyEvent {
  key?: string;
  shiftKey?: boolean;
  target?: unknown;
  defaultPrevented?: boolean;
  preventDefault?(): void;
}

/**
 * Keeps Tab and Shift+Tab among the focusable elements of `container` (a modal's content):
 * a Tab from the last goes to the first, a Shift+Tab from the first (or from the container
 * itself) to the last, and every other Tab moves as the page orders it. A Tab inside a modal
 * nested in `container` is that modal's to keep. Call it with the container's `keydown`. Returns
 * whether it moved focus (the key's default is prevented then).
 */
export function trapFocus(event: TabKeyEvent, container: Element | null | undefined): boolean {
  if (event.key !== "Tab" || event.defaultPrevented === true) return false;
  if (container === null || container === undefined) return false;
  const target = event.target as Partial<Element> | null | undefined;
  const owner =
    typeof target?.closest === "function" ? target.closest('[aria-modal="true"]') : null;
  if (owner !== null && owner !== container) return false;
  const all = tabStops(container);
  const first = all[0];
  const last = all[all.length - 1];
  if (first === undefined || last === undefined) return false;
  const active = container.ownerDocument.activeElement;
  const wraps = event.shiftKey ? active === first || active === container : active === last;
  if (!wraps) return false;
  event.preventDefault?.();
  (event.shiftKey ? last : first).focus();
  return true;
}

/**
 * What the user last did while an overlay was open, and so what closed it if it closed on that
 * (`watchOutsidePress` notes it, against the overlay's content):
 * - `"away"`: a press outside content that is not modal;
 * - `"pointer"`: any other press — in it, on its trigger, on a modal's backdrop;
 * - `"key"`: a key;
 * - `"scroll"`: something it is not in scrolled — a wheel, a scrollbar, a finger, a key that
 *   scrolls the page. A scroll does not replace `"away"`: only a press or a key forgets that.
 * Its next opening forgets it (`focusOrigin`), and so does giving focus back (`returnFocus`).
 * Nothing noted (a close by the program, before any input since it opened) reads as before: focus
 * goes back as the browser moves it.
 */
type ClosedBy = "away" | "pointer" | "key" | "scroll";
const closedBy = new WeakMap<Element, ClosedBy>();

/**
 * Gives focus back to `to` (the popup's trigger or field) as `popup` closes, in a way that depends
 * on what closed it (what the user last did while it was open, as `watchOutsidePress` noted it).
 * Core has no list of close reasons: each runtime calls this after the close has rendered, so the
 * reason is read from that note. Whom focus goes back to is `to`, as `focusOrigin` chose it (or a
 * runtime's own `back`); what closed the popup decides only whether it goes back, and how.
 *
 * | Closed by                                                | Focus goes back       | Page may scroll to it |
 * | -------------------------------------------------------- | --------------------- | --------------------- |
 * | A key: Escape, Enter/Space on an item or the trigger,    | yes (`onlyWhenLost`:  | yes — a keyboard user |
 * |   Tab out, a key that makes the program close it         |   only if lost)       |   must see where it is |
 * | A press outside, not modal                               | no: the press put it  | —                     |
 * | A press outside a modal (its backdrop)                   | yes                   | no                    |
 * | A press in it (an item, its close button), on its        | yes                   | no                    |
 * |   trigger, or a click that makes the program close it    |                       |                       |
 * |   (a link in it changing the route)                      |                       |                       |
 * | A scroll of something it is not in (a popover's          | only if lost, always  | no — never against    |
 * |   `scrollOutside`), however the page was scrolled        |   (even without       |   the user's scroll   |
 * |                                                          |   `onlyWhenLost`)     |                       |
 * | The program (`close()`, `open` set by the owner, a       | by what the user did  | as that row says      |
 * |   timer, a route change, the window losing focus) after  |   last, as above      |                       |
 * |   an input while it was open                             |                       |                       |
 * | The program with no input since it opened, or an overlay | yes (`onlyWhenLost`:  | yes, as the browser   |
 * |   no `watchOutsidePress` watched                         |   only if lost)       |   does                |
 * | Its trigger removed                                      | focusing what is gone does nothing          |
 *
 * Where it closed on a press outside it, and it is not modal, focus is not given back at all: it
 * goes where the press puts it (the element pressed, or the page where that takes none), as the
 * browser moves it — focus taken back to the trigger would scroll the page under the pointer
 * between the press and its release, and the release would land elsewhere.
 *
 * Otherwise, with `onlyWhenLost` (the default), focus goes back once `popup` has closed with focus
 * in it — on the popup, or on the page it fell to as the popup went — and focus that a press or a
 * Tab has already put somewhere else is left alone; without it, focus goes back wherever it is.
 * Closed by a scroll, focus is always given back only when lost: the user is at work elsewhere, and
 * focus left on the page or in the popup would be lost with it. Closed by a pointer or a scroll,
 * focus goes back without scrolling the page (`preventScroll`): the browser scrolls a focused
 * element out of view into it — Chromium and WebKit also one partly cut off, Firefox only one wholly
 * out of view; smoothly where the page asks for smooth scrolling — and that would pull the page
 * back against the scroll that closed it.
 * Returns whether it gave focus back.
 */
export function returnFocus(
  popup: Element | null | undefined,
  to: { focus(options?: { preventScroll?: boolean }): void } | null | undefined,
  onlyWhenLost = true,
): boolean {
  const by = popup === null || popup === undefined ? undefined : closedBy.get(popup);
  if (popup !== null && popup !== undefined) closedBy.delete(popup);
  if (to === null || to === undefined || by === "away") return false;
  const give = () => {
    if (by === "pointer" || by === "scroll") to.focus({ preventScroll: true });
    else to.focus();
  };
  if (!onlyWhenLost && by !== "scroll") {
    give();
    return true;
  }
  const document = popup?.ownerDocument ?? (to as Partial<Element>).ownerDocument ?? undefined;
  const focused = document?.activeElement ?? null;
  const lost = focused === null || focused === document?.body || popup?.contains(focused) === true;
  if (lost) give();
  return lost;
}

/** The last press on each document `notePresses` watches, and how many watch it. */
interface Presses {
  /** What the last press landed on; `null` once a key was pressed after it. */
  target: Element | null;
  watchers: number;
  stop(): void;
}
const presses = new WeakMap<object, Presses>();

/**
 * Notes, on `document`, what each press lands on — until a key is pressed after it — for
 * `focusOrigin` to read as an overlay opens on that press. A runtime calls it as each overlay that
 * gives focus back is put on the page, open or not: the press that opens it comes before it opens.
 * One pair of listeners per document, however many call it. Returns what stops this call's share.
 */
export function notePresses(
  document: Document | null | undefined = (globalThis as { document?: Document }).document,
): () => void {
  if (document === null || document === undefined) return () => {};
  let record = presses.get(document);
  if (record === undefined) {
    const press = (event: Event) => {
      const target = event.target as Partial<Element> | null;
      if (record)
        record.target = typeof target?.closest === "function" ? (target as Element) : null;
    };
    const key = () => {
      if (record) record.target = null;
    };
    const options = { capture: true, passive: true } as const;
    // A press is a `pointerdown`; a `click` alone is one too (what a script or an assistive
    // technology sends, with no pointer events). A key's own `click` (Enter on a button) comes
    // after its `keydown`, on the element that has focus.
    const stopPointer = listen(document, "pointerdown", press, options);
    const stopClick = listen(document, "click", press, options);
    const stopKey = listen(document, "keydown", key, options);
    const made: Presses = {
      target: null,
      watchers: 0,
      stop() {
        stopPointer();
        stopClick();
        stopKey();
        presses.delete(document);
      },
    };
    record = made;
    presses.set(document, made);
  }
  const shared = record;
  shared.watchers += 1;
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    shared.watchers -= 1;
    if (shared.watchers === 0) shared.stop();
  };
}

/**
 * The element an overlay opened from, noted as it opens, for focus to return to as it closes
 * (WAI-ARIA APG: a popup that closes gives focus back to the control that opened it). `returnFocus`
 * then decides whether focus goes back, and how; this decides only to what. The first of:
 *
 * | # | Where it comes from                                   | Taken when                         |
 * | - | ----------------------------------------------------- | ---------------------------------- |
 * | 1 | The runtime's own `back` (a menu's trigger)            | given: the runtime asks no further |
 * | 2 | What has focus as it opens (F)                        | an element that takes focus, not   |
 * |   |                                                       |   the page, not in `content` — but |
 * |   |                                                       |   see 2a, 2b                       |
 * | 2a| The control of 3, where F holds it and is not it      | the last input was a press (no key |
 * |   |                                                       |   since) whose nearest element     |
 * |   |                                                       |   that takes focus is the control  |
 * | 2b| The element of 4, where F holds it and is not it      | the last input was that press, it  |
 * |   |                                                       |   landed on no control of 3        |
 * | 3 | The control naming `content` (`controlOf`: its        | one names it                       |
 * |   |   trigger's `aria-controls`, `aria-describedby`)       |                                    |
 * | 4 | What the press that opened it landed on: the nearest  | the last input was that press (no  |
 * |   |   element there that takes focus (`notePresses`)      |   key since), not in `content`     |
 * | - | Nothing (`null`): focus stays where closing puts it   | none of these                      |
 *
 * Focus comes first: what a user had focused — a field, or a button they reached by keyboard and
 * opened with a key or a script — is where they were. But not an element around what they
 * operated: WebKit gives a button a pointer presses no focus, and gives it to the nearest ancestor
 * that takes focus instead (a `<main tabindex="-1">`, a dialog's content), so F is that ancestor
 * and the trigger is inside it (2a, 2b). Only that shape, F holding the control or the pressed
 * element, gives way: F apart from them is focus truly elsewhere — focus on A as a script opens an
 * overlay B's trigger names goes back to A, as before (`focusOrigin` tests: "is what has focus as
 * the overlay opens", "takes what has focus, then the control naming the content, then the
 * button pressed"); the control always first would take that from A. 2a and 2b read the press as
 * 4 does: only a press gives focus to an ancestor, so after a key F is where keyboard focus truly
 * is (a composite widget's container with `aria-activedescendant` too) and stays the origin. 2a
 * asks the strictest of the press: that its element is the control itself, not merely that a
 * control names the content — so 2a is 2b where the element pressed is the control. The element
 * is never F itself: a press on a button in F gives the button, one on F's own text gives F, which
 * is no reason to look past F.
 *
 * Where nothing has focus, the overlay was opened by a pointer in Safari (which gives a button
 * pressed with a pointer no focus, nor a link, a checkbox, a radio: on macOS and in WebKit
 * everywhere, focus left on the page where no ancestor takes it), or by the program: the trigger
 * naming it, else the button pressed (a controlled overlay opened from a button of the owner's,
 * which names no content). A key forgets the press, so an overlay a key opens, with nothing
 * focused and no trigger, keeps focus where closing puts it, as before.
 *
 * In Safari the trigger never showed focus as it was pressed. Focus put on it as the overlay closes
 * shows a focus ring as the browser decides (`:focus-visible`, measured 2026-12-19 in WebKit,
 * Chromium and Firefox — `placement.spec.ts`, `overlay-trigger-focus`): after Escape, Chromium shows
 * it; WebKit for a dialog, a drawer, a select and a speed dial, not for a popover, a menu, a date
 * picker; Firefox does not. Closed by a press in it, Chromium and Firefox do not show it, nor does
 * WebKit, but for a command palette (shown after Escape too). Focus is on the trigger in every case,
 * for a screen reader and the next key; nothing here changes what the browser shows.
 */
export function focusOrigin(content: Element | null | undefined): HTMLElement | null {
  // A new opening: what the user did while an earlier one was open is no longer what closes it.
  if (content !== null && content !== undefined) closedBy.delete(content);
  const document =
    content?.ownerDocument ?? (globalThis as { document?: Document | undefined }).document;
  if (document === undefined || document === null) return null;
  const outside = (element: Element) =>
    content === null || content === undefined || !holds(content, element);
  const takesFocus = (element: Element | null | undefined): element is HTMLElement =>
    element !== null &&
    element !== undefined &&
    typeof (element as Partial<HTMLElement>).focus === "function" &&
    outside(element);
  const control = content === null || content === undefined ? null : controlOf(content);
  const named = takesFocus(control) ? control : null;
  const pressed = presses.get(document)?.target;
  const from = pressed?.closest(FOCUSABLE_SELECTOR) ?? pressed?.closest("[tabindex]");
  const landed =
    takesFocus(from) && from.isConnected !== false && from !== document.body ? from : null;
  const focused = document.activeElement;
  if (takesFocus(focused) && focused !== document.body) {
    // Focus on an element around what a press, the last input, landed on: the browser gave it
    // there (WebKit, for a press on a button in an ancestor with a `tabindex`). What was pressed
    // is the origin — the control naming the content when the press landed on it (2a), else the
    // element pressed (2b): the same element, `landed`. After a key, focus is where it is (2).
    if (landed !== null && landed !== focused && focused.contains(landed)) return landed;
    return focused;
  }
  return named ?? landed;
}

/** An open overlay, as the stack of open overlays knows it. */
export interface OverlayEntry {
  /** The overlay it opened inside: its trigger, or its content, is in that one's content. */
  readonly parent: OverlayEntry | null;
  /** Its content as it is now. */
  content(): Element | null;
  /**
   * Whether no other open overlay is above it: none opened inside it, and none opened after it
   * that it is not itself inside. Of several open at once, only the topmost answers a press
   * outside.
   */
  isTopmost(): boolean;
  /** Whether `node` is in its content, or in the content of an overlay opened inside it. */
  contains(node: unknown): boolean;
  /** Takes it off the stack, as it closes. Safe to call more than once. */
  leave(): void;
}

export interface OverlayEntryOptions {
  /** Its content, read when asked (a runtime may render it after this is called). */
  content: () => Element | null | undefined;
  /**
   * The element it is opened from (its trigger, its field): the overlay whose content holds it is
   * this one's parent. Its content by default.
   */
  owner?: Element | null;
  /**
   * The parent, for a runtime that knows it — its component tree says so, where the page does not
   * (content rendered through a portal). A function is asked each time: a runtime may put the
   * inner overlay on the stack before the outer one. Found from `owner` when not given, or when the
   * function has none to give.
   */
  parent?: OverlayEntry | null | (() => OverlayEntry | null | undefined);
}

/** The overlays open on each document, in the order they opened. */
const stacks = new WeakMap<object, OverlayEntry[]>();

function stackOf(document: object): OverlayEntry[] {
  let stack = stacks.get(document);
  if (stack === undefined) {
    stack = [];
    stacks.set(document, stack);
  }
  return stack;
}

function isInside(entry: OverlayEntry, ancestor: OverlayEntry): boolean {
  // Parents are found from the page, so a page arranged against all sense could make a loop.
  const seen = new Set<OverlayEntry>();
  for (let up = entry.parent; up !== null && !seen.has(up); up = up.parent) {
    if (up === ancestor) return true;
    seen.add(up);
  }
  return false;
}

function holds(element: Element | null, node: unknown): boolean {
  return (
    element !== null && typeof node === "object" && node !== null && element.contains(node as Node)
  );
}

/** Of the open overlays of `stack` other than `except`, the innermost whose content holds `node`. */
function innermostHolding(
  stack: readonly OverlayEntry[],
  node: unknown,
  except?: OverlayEntry,
): OverlayEntry | undefined {
  let found: OverlayEntry | undefined;
  for (const entry of stack) {
    if (entry === except) continue;
    const content = entry.content();
    if (!holds(content, node)) continue;
    // Of two that hold it, the one inside the other; of two apart, the later.
    const best = found?.content() ?? null;
    if (found === undefined || best === null || !holds(content, best)) found = entry;
  }
  return found;
}

/** The innermost open overlay of `document` whose content holds `node`. */
export function overlayContaining(document: Document, node: unknown): OverlayEntry | undefined {
  return innermostHolding(stacks.get(document) ?? [], node);
}

/**
 * Puts an overlay on its document's stack of open overlays, as it opens; `leave()` takes it off.
 * Every overlay that closes on a press outside goes on the stack, so that of several open at once
 * — a date picker in a dialog in a drawer — a press is answered by the topmost alone. Its parent
 * is found as it is asked for, so overlays that open together, the inner one first, still know
 * which is inside which.
 */
export function enterOverlay(document: Document, options: OverlayEntryOptions): OverlayEntry {
  const stack = stackOf(document);
  let left = false;
  const entry: OverlayEntry = {
    get parent() {
      const known = typeof options.parent === "function" ? options.parent() : options.parent;
      if (known !== undefined && (known !== null || typeof options.parent !== "function"))
        return known;
      const owner = options.owner ?? options.content() ?? null;
      return innermostHolding(stack, owner, entry) ?? null;
    },
    content: () => options.content() ?? null,
    isTopmost() {
      const index = stack.indexOf(entry);
      if (index < 0) return true;
      return !stack.some(
        (other, at) =>
          other !== entry && (isInside(other, entry) || (at > index && !isInside(entry, other))),
      );
    },
    contains(node) {
      if (holds(entry.content(), node)) return true;
      return stack.some((other) => isInside(other, entry) && holds(other.content(), node));
    },
    leave() {
      if (left) return;
      left = true;
      const at = stack.indexOf(entry);
      if (at >= 0) stack.splice(at, 1);
    },
  };
  stack.push(entry);
  return entry;
}

/** The open overlays of `document`, in the order they opened. */
export function openOverlays(document: Document): readonly OverlayEntry[] {
  return [...(stacks.get(document) ?? [])];
}

/**
 * The element an overlay opened from `owner` is to be rendered into on the fallback path, where
 * it is not in the top layer: the content of the innermost open overlay holding `owner`, so that
 * the overlay it opens inside still holds it — its focus trap, its inside and outside — or else
 * the body.
 */
export function overlayContainer(owner: Element | null | undefined): Element | null {
  if (owner === null || owner === undefined) return null;
  const document = owner.ownerDocument;
  return overlayContaining(document, owner)?.content() ?? document.body;
}

export interface OutsidePressOptions {
  /** Owners that dismiss the overlay wait for a matching release outside the same layer. */
  activation?: "press" | "release";
  /**
   * The overlay's content first, then its own parts beside it that a press on is not outside
   * either (a trigger, a field). Read at each press; nothing is reported while the content is not
   * on the page.
   */
  inside: () => readonly (Element | null | undefined)[];
  /** Called with each press outside. */
  onPress: (event: Event) => void;
  /**
   * The overlay's place on the stack: a press is reported only while it is the topmost, and a
   * press in an overlay opened inside it is not outside it.
   */
  overlay?: OverlayEntry;
}

/**
 * Watches `document` for a press outside an overlay. Both kinds of press are heard — a page that
 * prevents `pointerdown` gets no `mousedown` after it — and the `mousedown` that follows a
 * `pointerdown` on the same element is the same press, reported once. A press on a modal's
 * backdrop lands on the dialog itself, outside its box: that is outside. What the user does while
 * it is open is noted, for `returnFocus` to read as the overlay closes: a press outside content that
 * is not modal (no `aria-modal`), so that the focus it moves is not taken back; any other press, a
 * key, or a scroll of something the content is not in, so that focus goes back without scrolling
 * the page after a pointer or a scroll, and with it after a key. A press outside a modal (on its
 * backdrop) moves no focus of its own (`keepFocusFromPress`): focus is where the modal keeps it, or
 * where it was given back as the press closed it. Returns what stops it.
 */
export function watchOutsidePress(document: Document, options: OutsidePressOptions): () => void {
  let pressed: EventTarget | null | undefined;
  let pending: { content: Element; id: number | undefined } | undefined;
  const cancel = () => {
    pending = undefined;
  };
  /** Each press and key, before anything on the page hears it: an earlier press is not this one. */
  const note = (by: ClosedBy) => {
    const content = options.inside()[0];
    if (content) closedBy.set(content, by);
  };
  const pointer = () => note("pointer");
  const key = () => {
    cancel();
    note("key");
  };
  /**
   * A scroll of anything the content is not in. Heard on the window, capturing: before any
   * listener on the document — a runtime's own, that closes the content on that scroll and may
   * give focus back at once — hears it. A press outside stays what it was.
   */
  const scroll = (event: Event) => {
    const content = options.inside()[0];
    if (!content || closedBy.get(content) === "away") return;
    if (holds(content, event.target) || options.overlay?.contains(event.target) === true) return;
    closedBy.set(content, "scroll");
  };
  const view = document.defaultView as Partial<EventTarget> | null | undefined;
  const scrolls: Pick<EventTarget, "addEventListener" | "removeEventListener"> =
    typeof view?.addEventListener === "function" ? (view as EventTarget) : document;
  const outside = (event: Event) => {
    const regions = options.inside();
    const content = regions[0];
    if (!content) return;
    const overlay = options.overlay;
    if (overlay !== undefined && !overlay.isTopmost()) return;
    // A press whose target is the content itself may be on its backdrop (a modal `<dialog>`): that
    // one `pressedOutside` settles by where it landed. Any other press in the overlay, or in one
    // opened inside it, is inside.
    if (overlay !== undefined && event.target !== content && overlay.contains(event.target)) return;
    if (!pressedOutside(event, regions)) return;
    return content;
  };
  const report = (event: Event) => {
    cancel();
    const content = outside(event);
    if (!content) return;
    if (content.getAttribute?.("aria-modal") !== "true") closedBy.set(content, "away");
    else keepFocusFromPress(document, event);
    if (options.activation === "release")
      pending = { content, id: (event as PointerEvent).pointerId };
    else options.onPress(event);
  };
  const release = (event: Event) => {
    if (!pending || pending.id !== (event as PointerEvent).pointerId) return;
    const { content } = pending;
    cancel();
    if (outside(event) !== content) return;
    // Implicit touch capture can keep the down target after moving into the overlay.
    const { clientX, clientY } = event as MouseEvent;
    const hit = document.elementFromPoint?.(clientX, clientY);
    if (
      hit === null ||
      (hit &&
        hit !== event.target &&
        (!pressedOutside({ target: hit, clientX, clientY }, options.inside()) ||
          options.overlay?.contains(hit)))
    )
      return;
    const { pointerId, pointerType } = event as PointerEvent;
    if (
      content.getAttribute?.("aria-modal") === "true" &&
      (pointerType === "touch" || pointerType === "pen")
    )
      keepClickFromPage(document, content, pointerId);
    options.onPress(event);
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
  const stops = [
    listen(document, "pointerdown", pointer, true),
    listen(document, "keydown", key, true),
    listen(scrolls, "scroll", scroll, { capture: true, passive: true }),
    listen(document, "pointerdown", pointerDown),
    listen(document, "mousedown", mouseDown),
  ];
  if (options.activation === "release")
    stops.push(
      listen(document, "pointerup", release),
      listen(document, "mouseup", release),
      listen(document, "pointercancel", cancel),
    );
  return () => {
    for (const stop of stops) stop();
  };
}

/**
 * A backdrop press must preserve focus until a modal closes and focus goes back to the trigger
 * (`returnFocus`) before the browser moves focus for that press: on its `mousedown`, which comes
 * after (after the touch ends, for a finger), on what is under the pointer once the modal is gone —
 * the page, which would take focus from the trigger. That move is cancelled: this press's
 * `mousedown`, or the press itself when it is one. WebKit sends no `mousedown` where the element
 * pressed is gone (a runtime that takes the modal off the page as it closes), and still moves focus
 * to nothing: focus that leaves an element for nothing during the press is given back to it, without
 * scrolling, as the press ends (its `mouseup`). The wait ends there, or with the next press where no
 * `mouseup` comes (the page prevented this one's `pointerdown`).
 */
function keepFocusFromPress(document: Document, press: Event): void {
  if (press.type === "mousedown") {
    press.preventDefault();
    return;
  }
  let lost: HTMLElement | null = null;
  const cancel = (event: Event) => event.preventDefault();
  const blurred = (event: Event) => {
    const from = event.target as Partial<HTMLElement> | null;
    if ((event as FocusEvent).relatedTarget === null && typeof from?.focus === "function")
      lost = from as HTMLElement;
  };
  const stop = () => {
    for (const remove of listeners) remove();
  };
  const end = () => {
    stop();
    const focused = document.activeElement;
    if (lost?.isConnected === true && (focused === null || focused === document.body))
      lost.focus({ preventScroll: true });
  };
  // Added as this press is dispatched: none of them hears it.
  const listeners = [
    listen(document, "mousedown", cancel, true),
    listen(document, "focusout", blurred, true),
    listen(document, "mouseup", end, true),
    listen(document, "pointerdown", stop, true),
    listen(document, "pointercancel", stop, true),
  ];
}

/**
 * A finger's click comes after its release, on what is under it by then: where that release closed
 * a modal, the page behind it, which was not what was pressed. That click is kept from the page. It
 * is known by its pointer: one made by a key, a screen reader or a script goes through, as does one
 * on a modal its owner kept open. The wait ends with the next click, press or key.
 */
function keepClickFromPage(document: Document, content: Element, pointerId: number): void {
  const stop = () => {
    for (const remove of listeners) remove();
  };
  const click = (event: Event) => {
    stop();
    if ((event as PointerEvent).pointerId !== pointerId || holds(content, event.target)) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const listeners = [
    listen(document, "click", click, true),
    listen(document, "pointerdown", stop, true),
    listen(document, "keydown", stop, true),
  ];
}

/** The form `element` takes part in: the one `form` names by ID, else its own, else its ancestor. */
export function formOf(element: Element | null | undefined, form?: string): HTMLFormElement | null {
  if (element === null || element === undefined) return null;
  const named = form === undefined ? null : element.ownerDocument.getElementById(form);
  if (named !== null && named.localName === "form") return named as HTMLFormElement;
  const own = (element as Partial<HTMLInputElement>).form;
  if (own !== undefined && own !== null) return own;
  return element.closest("form");
}

/**
 * Calls `onReset` as the form `element` takes part in is reset (see `formOf`), for a control that
 * holds its value where the browser's own reset cannot reach. A reset that a listener before this
 * one cancelled leaves the form's values, and so the control's, as they are. Returns what stops it.
 */
export function watchFormReset(
  element: Element | null | undefined,
  onReset: (event: Event) => void,
  form?: string,
): () => void {
  const owner = formOf(element, form);
  if (owner === null) return () => {};
  const listener = (event: Event) => {
    if (!event.defaultPrevented) onReset(event);
  };
  return listen(owner, "reset", listener);
}

/**
 * The options of a listbox whose options a runtime renders, in the order of the page: each element
 * marked as `component`'s `item` part in `listbox`, as `itemOf` knows it. Elements it does not
 * know are left out.
 */
export function collectItems(
  listbox: Element | null | undefined,
  component: string,
  itemOf: (element: Element) => CollectionItem | undefined,
): CollectionItem[] {
  if (listbox === null || listbox === undefined) return [];
  const selector = `[data-wui-component="${component}"][data-part="item"]`;
  return Array.from(listbox.querySelectorAll(selector)).flatMap((option) => {
    const item = itemOf(option);
    return item === undefined ? [] : [item];
  });
}

/** An element's box, in the coordinates pointer events use; `undefined` for anything else. */
export function measureElement(
  element: unknown,
): { left: number; top: number; width: number; height: number } | undefined {
  if (typeof (element as Partial<Element> | null)?.getBoundingClientRect !== "function")
    return undefined;
  const box = (element as Element).getBoundingClientRect();
  return { left: box.left, top: box.top, width: box.width, height: box.height };
}

/** The writing direction `element` is laid out in, as the stylesheet resolved it. */
export function readDirection(element: unknown): "ltr" | "rtl" {
  const view = (element as Partial<Element> | null)?.ownerDocument?.defaultView;
  if (view === null || view === undefined) return "ltr";
  return view.getComputedStyle(element as Element).direction === "rtl" ? "rtl" : "ltr";
}
