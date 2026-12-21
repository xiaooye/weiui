/*
 * The driver the scenarios run against. A runtime supplies a `RuntimeAdapter` — how to mount a
 * named fixture, and how to let its renderer settle after a user action — and `createDomDriver`
 * does the rest with plain DOM events, the same for every runtime: keys, clicks, hover, and the
 * queries a screen reader user or an accessibility-tree agent has.
 *
 * Events are dispatched the way a browser does for a real user, including the default actions a
 * test DOM such as jsdom leaves out: Tab moves focus, Enter and Space activate buttons, Space
 * toggles a checkbox, a press focuses what it lands on, typed text goes into a field.
 */

import {
  activeDescendantOf,
  allByRole,
  describe,
  isFocusable,
  isInaccessible,
  nameOf,
  type RoleQuery,
  roleOf,
  tabOrder,
} from "./a11y";

/** What a runtime gives the driver. */
export interface RuntimeAdapter {
  /** The runtime's name, for messages: `react`, `vue`, `svelte`, `elements`. */
  readonly name: string;
  /**
   * Renders the fixture called `fixture` (see `fixtureContracts`) into `container`, which is
   * already in the document. Returns what unmounts it. Throws for a fixture it does not have.
   */
  mount(fixture: string, container: HTMLElement): Promise<() => void | Promise<void>>;
  /**
   * Runs `action` — a burst of DOM events — and resolves once the runtime has rendered what they
   * caused and run its effects (React: inside `act`; Vue: then `nextTick`; Elements: then a
   * microtask).
   */
  settle(action: () => void | Promise<void>): Promise<void>;
  /**
   * Optional: moves the runtime's clock `ms` forward, running every timer that falls due (the test
   * runner's fake timers: `vi.advanceTimersByTime`). Without it, `Driver.advance` throws, and only
   * the scenarios that wait need it.
   */
  advance?(ms: number): void | Promise<void>;
  /**
   * The development checks of every part in `root`, reported rather than printed: `inspect` from
   * `@weiui/core/inspect`, which every runtime depends on. Without it, `Driver.inspect` throws.
   */
  inspect?(root: ParentNode): readonly InspectedProblem[];
}

/** What `inspect` reports for one element: the fields a scenario reads. */
export interface InspectedProblem {
  readonly code: string;
  readonly component: string;
  readonly part: string;
  readonly element: Element;
  readonly root: Element;
}

/** Which of the announcer's two regions said something. */
export type AnnouncePriority = "polite" | "assertive";

export interface ComposeOptions {
  /**
   * Safari's order: `compositionend` before the committing `keydown`, which then has `keyCode`
   * 229 and `isComposing` false. @default false
   */
  endBeforeKeydown?: boolean;
}

/** How a fixture is mounted. */
export interface MountOptions {
  /**
   * The writing direction the fixture is laid out in: the element it mounts into carries
   * `dir="rtl"` (or `"ltr"`), so every part inside reads it as a browser does — its computed
   * `direction`, or the nearest `dir`. @default the document's (left to right)
   */
  direction?: "ltr" | "rtl";
  /**
   * What a pointer press gives focus to while this fixture is mounted (`PressFocus`): `"safari"`
   * tries it as WebKit presses, in any test DOM. @default the driver's own
   */
  pressFocus?: PressFocus;
}

export interface KeyOptions {
  shift?: boolean;
  alt?: boolean;
  ctrl?: boolean;
  meta?: boolean;
  /**
   * The platform's own modifier for a shortcut, as Core's `mod` reads it: ⌘ (`meta`) on an Apple
   * platform — what Safari says it runs on — and Ctrl elsewhere.
   */
  mod?: boolean;
}

/** `options` with `mod` said as the modifier this page's platform has for it (`meta` or `ctrl`). */
export function platformKeys(options: KeyOptions): KeyOptions {
  const { mod, ...rest } = options;
  if (mod !== true) return rest;
  const navigator = globalThis.navigator as
    | (Navigator & { userAgentData?: { platform?: string } })
    | undefined;
  const platform = navigator?.userAgentData?.platform || navigator?.platform || "";
  return /mac|iphone|ipad|ipod|ios/i.test(platform)
    ? { ...rest, meta: true }
    : { ...rest, ctrl: true };
}

/**
 * What a pointer press gives focus to. `"any"`: the nearest focusable element it lands in, as
 * Chromium and Firefox do. `"safari"`: as WebKit does, where a press gives no focus to a button,
 * a checkbox, a radio, a range or a link unless it has a `tabindex` attribute — only to a text
 * field, a `select`, and what has a `tabindex` or is editable; focus is on the page itself
 * otherwise.
 */
export type PressFocus = "any" | "safari";

export interface DomDriverOptions {
  /** @default "any" */
  pressFocus?: PressFocus;
}

/** What a scenario can do and see. Everything is found by role and name; nothing by markup. */
/** A point of an element's box, as fractions of it (`Driver.clickAt`). */
export interface BoxPoint {
  /** 0 at the inline-start edge, 1 at the inline-end edge. */
  readonly inline: number;
  /** 0 at the top, 1 at the bottom. */
  readonly block: number;
}

export interface Driver {
  readonly runtime: string;
  /** Mounts a fixture by name; any earlier one is unmounted first. */
  mount(fixture: string, options?: MountOptions): Promise<void>;
  /** Presses a key (a `KeyboardEvent.key`: `"Enter"`, `" "`, `"ArrowDown"`, `"a"`) on the focused element. */
  press(key: string, options?: KeyOptions): Promise<void>;
  /** Presses `Tab` (or `Shift+Tab`) `times` times. */
  tab(options?: { shift?: boolean; times?: number }): Promise<void>;
  /** Types `text` into the focused element, one key at a time. */
  type(text: string): Promise<void>;
  /** A primary-button press and release on `target`. */
  click(target: Element): Promise<void>;
  /**
   * A primary-button press and release at a point of `target`'s box, given as fractions of it:
   * `inline` from its inline-start edge (the right one, right to left) to its inline-end edge,
   * `block` from its top to its bottom. For what takes a value from where it is pressed (a
   * slider's track, a color area): WCAG 2.5.7's single press in place of a drag. A test DOM lays
   * nothing out, so every point of it is its corner: a scenario checks the outcome only where
   * `inlinePosition` has an answer.
   */
  clickAt(target: Element, point: BoxPoint): Promise<void>;
  /**
   * Presses the primary button on `target` and holds it: the down half of a click. The pointer
   * can then move (`hover`, `unhover`) before `pointerUp` releases it: WCAG 2.5.2 asks that a
   * press that is moved off its target before it is released does nothing.
   */
  pointerDown(target: Element): Promise<void>;
  /**
   * Releases the held button where the pointer now is. A click follows as a browser sends it: to
   * the nearest element holding both where the button went down and where it came up.
   */
  pointerUp(): Promise<void>;
  /**
   * The element a pointer press on `target` leaves focus on, or `null` for the page itself: the
   * nearest focusable element it lands in — but in Safari no button, checkbox, radio, range or
   * link without a `tabindex` (`PressFocus`). A scenario that goes on by keyboard from what it pressed, or says
   * where focus is after a press, asks here rather than taking the pressed element to have it.
   */
  pressFocus(target: Element): Element | null;
  /** Moves the pointer onto `target`. */
  hover(target: Element): Promise<void>;
  /** Moves the pointer off whatever it is on, onto the page body. */
  unhover(): Promise<void>;
  /** Waits for the next animation frame, and for the runtime to render what happened in it. */
  frame(): Promise<void>;
  /** The one element with `role` (and `name`) in the accessibility tree; throws for none or several. */
  getByRole(role: string, query?: RoleQuery): Element;
  /** The element with `role` (and `name`) in the accessibility tree, or `null`. Throws for several. */
  queryByRole(role: string, query?: RoleQuery): Element | null;
  /** Every element with `role` (and `name`) in the accessibility tree, in page order. */
  getAllByRole(role: string, query?: RoleQuery): Element[];
  /** The element that has focus, or `null` when focus is on the page itself. */
  focused(): Element | null;
  /** What `inspect` (`@weiui/core/inspect`) finds wrong on the whole page, overlays at its end too. */
  inspect(): readonly InspectedProblem[];
  /**
   * What has the user's attention: the focused element, or the element its
   * `aria-activedescendant` points at (a highlighted option or menu item).
   */
  active(): Element | null;
  /**
   * Types `text` through an input method into the focused field and commits it with Enter, in the
   * order the browser sends it: `compositionstart`, `input` (the composed text, `isComposing`), the
   * committing `keydown` (`key` "Enter", `keyCode` 229, `isComposing`), `compositionend`. The
   * committing Enter has no default action: it ends the composition, never adds a line.
   */
  compose(text: string, options?: ComposeOptions): Promise<void>;
  /**
   * Pastes into the focused element: text, or files. Unless the `paste` event is prevented, pasted
   * text goes into a text field as typed text would.
   */
  paste(content: string | readonly File[]): Promise<void>;
  /**
   * Drags `files` onto `target` and drops them: `dragenter`, `dragover`, then `drop` if the
   * `dragover` was prevented (as a browser drops only on a target that accepts), else `dragleave`.
   */
  drop(target: Element, files: readonly File[]): Promise<void>;
  /**
   * Scrolls `element` so that `distanceFromEnd` pixels of it lie past its end, and fires `scroll`.
   * In a `flex-direction: column-reverse` scroller the end is at `scrollTop` 0.
   */
  scrollTo(element: Element, distanceFromEnd: number): Promise<void>;
  /**
   * Where the centre of `element` lies along the inline axis of `within`, as the page is laid out:
   * 0 at its inline-start edge, 1 at its inline-end edge (right to left, counted from the right).
   * `undefined` where nothing is laid out (a test DOM, whose boxes are all empty): a scenario
   * checks a position only where there is one.
   */
  inlinePosition(element: Element, within: Element): number | undefined;
  /**
   * What the announcer's live regions (`data-wui-component="announcer"`) held since the fixture
   * was mounted, in order, each text once each time it was written; only one region's with
   * `priority`.
   */
  announcements(options?: { priority?: AnnouncePriority }): string[];
  /**
   * What every live region of the page said since the fixture was mounted, in order, each text
   * once each time it was written: an element with `aria-live` polite or assertive, or with the
   * role `status`, `alert` or `log` (live by their role) — the component's own, or one it shares
   * with the page. As with a screen reader, a region is heard when its text changes, not when it
   * is added to the page already holding text — except an `alert`, heard as it arrives. Only polite regions (`status`, `log`, `aria-live="polite"`) or assertive ones
   * (`alert`, `aria-live="assertive"`) with `priority`.
   */
  spoken(options?: { priority?: AnnouncePriority }): string[];
  /**
   * Runs `open` — the user's action that opens the browser's file chooser (a click on a "Browse"
   * button, Enter on a drop zone) — and chooses `files` in it: the `input type="file"` that the
   * action clicked receives them, then `input` and `change`, as a browser does when the chooser
   * closes. Throws when the action opened no file chooser.
   */
  chooseFiles(files: readonly File[], open: () => Promise<void>): Promise<void>;
  /**
   * Chooses the option named `option` of a native `select` through the browser's own picker: a
   * press on the select (which focuses it), then the option chosen — the select's value changes,
   * then `input` and `change`. Throws for an option that is not there or is disabled.
   */
  selectOption(target: Element, option: string): Promise<void>;
  /** Moves the clock `ms` forward through the runtime's `RuntimeAdapter.advance`, and settles. */
  advance(ms: number): Promise<void>;
  /** Unmounts whatever is mounted. */
  cleanup(): Promise<void>;
}

type EventInit = MouseEventInit &
  KeyboardEventInit & { pointerType?: string; isPrimary?: boolean; keyCode?: number };
/** Any event constructor: `MouseEvent`, `KeyboardEvent`… */
type EventKind = new (type: string, init?: EventInit) => Event;

/** The elements a screen reader reads out when their text changes. */
const LIVE_REGIONS = '[aria-live], [role~="status"], [role~="alert"], [role~="log"]';

/** A live region's politeness: its `aria-live`, else its role's; `undefined` for `off`. */
function livePriority(region: Element): AnnouncePriority | undefined {
  const live = region.getAttribute("aria-live");
  if (live === "polite" || live === "assertive") return live;
  if (live !== null) return undefined;
  const role = region.getAttribute("role")?.trim().split(/\s+/)[0];
  if (role === "alert") return "assertive";
  if (role === "status" || role === "log") return "polite";
  return undefined;
}

/** A driver for `adapter`, on the current document. */
export function createDomDriver(adapter: RuntimeAdapter, options: DomDriverOptions = {}): Driver {
  const driverPressFocus = options.pressFocus ?? "any";
  let pressFocusKind = driverPressFocus;
  const document = globalThis.document;
  const view = (document.defaultView ?? globalThis) as Window & typeof globalThis;
  let container: HTMLElement | undefined;
  let unmount: (() => void | Promise<void>) | undefined;
  let hovered: Element | undefined;
  let heard: { text: string; priority: AnnouncePriority }[] = [];
  let listening: MutationObserver | undefined;
  /** What each announcer region held when last looked at. */
  const lastHeld = new WeakMap<Element, string>();
  let spokenHeard: { text: string; priority: AnnouncePriority }[] = [];
  /** What each live region held when last looked at. */
  const lastSpoken = new WeakMap<Element, string>();
  /** Undoes the direction a test DOM was taught for the mounted fixture. */
  let undoDirection: (() => void) | undefined;

  const fire = (target: EventTarget, type: string, Kind: EventKind, init: EventInit = {}) =>
    target.dispatchEvent(
      new Kind(type, { bubbles: true, cancelable: true, composed: true, ...init }),
    );
  const pointer: EventKind =
    typeof view.PointerEvent === "function" ? view.PointerEvent : view.MouseEvent;

  const focusedElement = () => {
    const active = document.activeElement;
    return active === null || active === document.body ? null : active;
  };
  const focusOn = (element: Element | null) => {
    if (element === null) (document.activeElement as HTMLElement | null)?.blur?.();
    else (element as HTMLElement).focus();
  };

  const isButtonLike = (element: Element) =>
    element.localName === "button" ||
    (element.localName === "input" &&
      ["button", "submit", "reset", "image"].includes((element as HTMLInputElement).type)) ||
    element.localName === "summary";
  const isCheckable = (element: Element) =>
    element.localName === "input" &&
    ["checkbox", "radio"].includes((element as HTMLInputElement).type);
  const isTextField = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
    element.localName === "textarea" ||
    (element.localName === "input" &&
      !isButtonLike(element) &&
      !isCheckable(element) &&
      !["range", "color", "file", "hidden"].includes((element as HTMLInputElement).type));
  const disabled = (element: Element) => (element as HTMLButtonElement).disabled === true;

  /** The click a browser dispatches as a button's or a link's activation. */
  const activate = (element: Element) => {
    if (disabled(element)) return;
    fire(element, "click", view.MouseEvent, { detail: 0, button: 0 });
  };

  /** Writes a field's value through the element's own setter, so every framework sees it change. */
  const setValue = (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    const prototype = Object.getPrototypeOf(field) as object;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    if (setter) setter.call(field, value);
    else field.value = value;
    try {
      field.setSelectionRange?.(value.length, value.length);
    } catch {
      // A field with no text selection (`email`, `number`): the caret is the browser's own.
    }
  };

  const moveFocusByTab = (backward: boolean) => {
    const current = document.activeElement;
    const order = tabOrder(document.body, { from: current });
    if (order.length === 0) return;
    let index = current === null ? -1 : order.indexOf(current as HTMLElement);
    if (index < 0 && current !== null && current !== document.body) {
      // Focus is on something outside the tab order (an item, a list): continue from where it is.
      const after = order.findIndex(
        (element) =>
          (current.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      );
      index = after < 0 ? order.length : after;
      if (!backward) index -= 1;
    }
    // A browser does not wrap: past the first or last tabbable element, focus leaves the page
    // (to the browser's own UI) and the document has no focused element.
    const wasOnPage = current !== null && current !== document.body;
    const next = backward
      ? wasOnPage
        ? order[index - 1]
        : order[order.length - 1]
      : order[index + 1];
    if (next !== undefined) next.focus();
    else if (wasOnPage) focusOn(null);
  };

  const keyEvent = (key: string, options: KeyOptions): EventInit => ({
    key,
    code:
      key.length === 1
        ? /[a-z]/i.test(key)
          ? `Key${key.toUpperCase()}`
          : key === " "
            ? "Space"
            : ""
        : key,
    shiftKey: options.shift ?? false,
    altKey: options.alt ?? false,
    ctrlKey: options.ctrl ?? false,
    metaKey: options.meta ?? false,
  });

  /** Whether a pointer press gives `element` focus (`PressFocus`). */
  const takesPressFocus = (element: Element) => {
    if (!isFocusable(element)) return false;
    if (pressFocusKind === "any" || element.hasAttribute("tabindex")) return true;
    if (element.localName === "input") return isTextField(element);
    return !["button", "a", "area"].includes(element.localName);
  };
  const pressFocus = (target: Element) => {
    let focusable: Element | null = target;
    while (focusable !== null && !takesPressFocus(focusable)) focusable = focusable.parentElement;
    return focusable;
  };

  /** One step of a user action: its events, then whatever the runtime does about them. */
  const step = (action: () => void) => adapter.settle(action);
  const focusedOrBody = () => document.activeElement ?? document.body;

  /** How many more characters a field takes before its `maxlength`; `Infinity` without one. */
  const room = (field: HTMLInputElement | HTMLTextAreaElement) =>
    field.maxLength >= 0
      ? Math.max(0, field.maxLength - field.value.length)
      : Number.POSITIVE_INFINITY;

  /** Text fields the user edited since their last `change`. */
  const edited = new WeakSet<Element>();
  /** A browser's `change` for a text field: once the user's edit is committed (Enter, or leaving it). */
  const commit = (field: Element) => {
    if (!edited.has(field)) return;
    edited.delete(field);
    fire(field, "change", view.Event);
  };
  const onFocusOut = (event: Event) => {
    if (event.target instanceof view.Element) commit(event.target);
  };

  /** Enter in a form's field: the form's default button is pressed, or a lone field submits it. */
  const submitImplicitly = (field: HTMLInputElement | HTMLTextAreaElement) => {
    const form = field.form;
    if (form === null) return;
    const controls = Array.from(form.elements);
    const submitter = controls.find(
      (control) =>
        (control.localName === "button" && (control as HTMLButtonElement).type === "submit") ||
        (control.localName === "input" &&
          ["submit", "image"].includes((control as HTMLInputElement).type)),
    );
    if (submitter !== undefined) {
      activate(submitter);
      return;
    }
    if (
      controls.filter((control) => control.localName === "input" && isTextField(control)).length ===
      1
    )
      form.requestSubmit();
  };

  const isRange = (element: Element): element is HTMLInputElement =>
    element.localName === "input" && (element as HTMLInputElement).type === "range";
  /**
   * A native range input's keys: an arrow moves it a step (Left and Right swapped right to left),
   * Home and End to its ends; then `input` and `change`, as a browser does.
   */
  const stepRange = (range: HTMLInputElement, key: string) => {
    const min = Number.parseFloat(range.min) || 0;
    const max = range.max === "" ? 100 : Number.parseFloat(range.max);
    const step = range.step === "any" ? 1 : Number.parseFloat(range.step) || 1;
    const rtl = view.getComputedStyle(range).direction === "rtl";
    const by: Record<string, number> = {
      ArrowUp: step,
      ArrowRight: rtl ? -step : step,
      ArrowDown: -step,
      ArrowLeft: rtl ? step : -step,
    };
    const value = Number.parseFloat(range.value);
    const next =
      key === "Home"
        ? min
        : key === "End"
          ? max
          : by[key] === undefined
            ? undefined
            : Math.min(max, Math.max(min, value + (by[key] as number)));
    if (next === undefined || next === value) return;
    setValue(range, String(next));
    fire(range, "input", view.Event);
    fire(range, "change", view.Event);
  };

  /** What the browser does when a key's keydown was not prevented. */
  const keyDefault = (key: string, options: KeyOptions, target: Element, now: Element) => {
    const shortcut = options.ctrl || options.meta || options.alt;
    if (key === "Tab") moveFocusByTab(options.shift ?? false);
    else if (key === "Enter" && now === target && !shortcut) {
      if (isButtonLike(now) || (now.localName === "a" && now.hasAttribute("href"))) activate(now);
      else if (now.localName === "textarea" && !(now as HTMLTextAreaElement).readOnly) {
        // A textarea's Enter, with or without Shift, inserts a line break.
        if (room(now as HTMLTextAreaElement) === 0) return;
        setValue(now as HTMLTextAreaElement, `${(now as HTMLTextAreaElement).value}\n`);
        edited.add(now);
        fire(now, "input", view.InputEvent, { inputType: "insertLineBreak" } as EventInit);
      } else if (isTextField(now)) {
        // An input's Enter commits what was typed, then submits its form.
        commit(now);
        submitImplicitly(now);
      }
    } else if (key.length === 1 && !shortcut && isTextField(now) && !now.readOnly) {
      // A field at its `maxlength` takes no more.
      if (room(now) === 0) return;
      setValue(now, now.value + key);
      edited.add(now);
      fire(now, "input", view.InputEvent, { data: key, inputType: "insertText" } as EventInit);
    } else if (key === "Backspace" && isTextField(now) && !now.readOnly) {
      if (now.value === "") return;
      setValue(now, now.value.slice(0, -1));
      edited.add(now);
      fire(now, "input", view.InputEvent, { inputType: "deleteContentBackward" } as EventInit);
    } else if (isRange(now) && !disabled(now) && !shortcut) stepRange(now, key);
  };

  /*
   * A key, in the order a browser handles it: the keydown, and all its listeners set off (a
   * framework renders and runs its effects in the microtasks that follow the event); then the
   * key's default action — where focus is by then; then its release, and Space's activation.
   */
  const pressKey = async (key: string, options: KeyOptions) => {
    const init = keyEvent(key, options);
    let target: Element = document.body;
    let proceed = true;
    await step(() => {
      target = focusedOrBody();
      proceed = fire(target, "keydown", view.KeyboardEvent, init);
    });
    let now: Element = document.body;
    let released = true;
    await step(() => {
      if (proceed) keyDefault(key, options, target, focusedOrBody());
      now = focusedOrBody();
      released = fire(now, "keyup", view.KeyboardEvent, init);
    });
    // Space activates on release, when neither its press nor its release was handled.
    if (key === " " && proceed && released && now === target && !disabled(now))
      if (isButtonLike(now) || isCheckable(now)) await step(() => activate(now));
  };

  /*
   * A primary-button press and release, in the order a browser handles it: the press; then the
   * focus it moves, once its listeners and what they set off have run; then the release and the
   * click. A disabled control hears the pointer but neither the mouse nor the click.
   */
  /** Where the button went down and is still held (`pointerDown`), and the point it is at. */
  let held: { readonly target: Element; readonly at: MouseEventInit } | undefined;

  /** The page coordinates of a point of `target`'s box; a test DOM's boxes are all at 0, 0. */
  const pagePoint = (target: Element, point: BoxPoint): MouseEventInit => {
    const box = target.getBoundingClientRect();
    const rtl = view.getComputedStyle(target).direction === "rtl";
    return {
      clientX: box.left + box.width * (rtl ? 1 - point.inline : point.inline),
      clientY: box.top + box.height * point.block,
    };
  };

  const downInit = (at: MouseEventInit): EventInit => ({
    button: 0,
    buttons: 1,
    detail: 1,
    pointerType: "mouse",
    isPrimary: true,
    ...at,
  });

  /** The down half of a press on `target`: the events, then the focus a press leaves. */
  const pointerDownOn = async (target: Element, at: MouseEventInit) => {
    const init = downInit(at);
    const inert = disabled(target);
    let proceed = false;
    await step(() => {
      if (hovered !== target) hoverNow(target);
      fire(target, "pointerdown", pointer, init);
      proceed = !inert && fire(target, "mousedown", view.MouseEvent, init);
    });
    if (proceed)
      await step(() => {
        // A press focuses the nearest element it lands in that takes focus from one, or leaves
        // focus on the page.
        const focusable = pressFocus(target);
        if (focusable !== document.activeElement) focusOn(focusable);
      });
  };

  /**
   * The up half, on `target` (where the pointer is now): the click goes to the nearest element
   * that holds both it and `from`, where the button went down.
   */
  const pointerUpOn = async (target: Element, from: Element, at: MouseEventInit) => {
    const init = { ...downInit(at), buttons: 0 };
    await step(() => {
      fire(target, "pointerup", pointer, init);
      if (disabled(target)) return;
      fire(target, "mouseup", view.MouseEvent, init);
      let clicked: Element | null = from;
      while (clicked !== null && !clicked.contains(target)) clicked = clicked.parentElement;
      if (clicked !== null && !disabled(from)) fire(clicked, "click", view.MouseEvent, init);
    });
  };

  const pressPointer = async (target: Element, at: MouseEventInit = {}) => {
    await pointerDownOn(target, at);
    await pointerUpOn(target, target, at);
  };

  const leaveNow = (to: Element) => {
    const from = hovered;
    if (from === undefined || from === to) return;
    const init: EventInit = { relatedTarget: to, pointerType: "mouse", isPrimary: true };
    fire(from, "pointerout", pointer, init);
    fire(from, "mouseout", view.MouseEvent, init);
    for (
      let node: Element | null = from;
      node !== null && !node.contains(to);
      node = node.parentElement
    ) {
      fire(node, "pointerleave", pointer, { ...init, bubbles: false, cancelable: false });
      fire(node, "mouseleave", view.MouseEvent, { ...init, bubbles: false, cancelable: false });
    }
  };

  const hoverNow = (target: Element) => {
    const from = hovered;
    if (from === target) return;
    leaveNow(target);
    const init: EventInit = { relatedTarget: from ?? null, pointerType: "mouse", isPrimary: true };
    fire(target, "pointerover", pointer, init);
    fire(target, "mouseover", view.MouseEvent, init);
    const entered: Element[] = [];
    for (
      let node: Element | null = target;
      node !== null && !(from?.contains(node) ?? false) && !node.contains(from ?? null);
      node = node.parentElement
    )
      entered.unshift(node);
    for (const node of entered) {
      fire(node, "pointerenter", pointer, { ...init, bubbles: false, cancelable: false });
      fire(node, "mouseenter", view.MouseEvent, { ...init, bubbles: false, cancelable: false });
    }
    fire(target, "pointermove", pointer, init);
    fire(target, "mousemove", view.MouseEvent, init);
    hovered = target;
  };

  /** Records what each announcer region says now, if it says something new. */
  const listen = () => {
    for (const region of document.querySelectorAll('[data-wui-component="announcer"][data-part]')) {
      const part = region.getAttribute("data-part");
      if (part !== "polite" && part !== "assertive") continue;
      const text = (region.textContent ?? "").replace(/\s+/g, " ").trim();
      if (text === (lastHeld.get(region) ?? "")) continue;
      lastHeld.set(region, text);
      if (text !== "") heard.push({ text, priority: part });
    }
    for (const region of document.querySelectorAll(LIVE_REGIONS)) {
      const priority = livePriority(region);
      if (priority === undefined) continue;
      const text = (region.textContent ?? "").replace(/\s+/g, " ").trim();
      const before = lastSpoken.get(region);
      if (text === before) continue;
      lastSpoken.set(region, text);
      // A region is read out when what it holds changes, not when it arrives already holding it
      // (as a screen reader does): it must be on the page before its text. An alert is the
      // exception: one is read out as it arrives.
      const arrivingAlert = before === undefined && roleOf(region) === "alert";
      if ((before !== undefined || arrivingAlert) && text !== "")
        spokenHeard.push({ text, priority });
    }
  };
  const startListening = () => {
    heard = [];
    spokenHeard = [];
    // A region already on the page (one a runtime shares across mounts) is heard from what it
    // says next, not from what it said for the fixture before.
    for (const region of document.querySelectorAll(LIVE_REGIONS))
      lastSpoken.set(region, (region.textContent ?? "").replace(/\s+/g, " ").trim());
    listening?.disconnect();
    if (typeof view.MutationObserver !== "function") return;
    listening = new view.MutationObserver(listen);
    listening.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-live", "role"],
    });
  };
  const stopListening = () => {
    if (listening !== undefined) listen();
    listening?.disconnect();
    listening = undefined;
  };

  /**
   * A `DataTransfer` holding `files` and `text`: the page's own where it can make one, else an
   * object with the same reading surface (a test DOM such as jsdom has none).
   */
  const transferOf = (files: readonly File[], text?: string): DataTransfer => {
    if (typeof view.DataTransfer === "function") {
      try {
        const real = new view.DataTransfer();
        for (const file of files) real.items.add(file);
        if (text !== undefined) real.setData("text/plain", text);
        return real;
      } catch {
        // An engine that cannot build one by hand: fall through to the stand-in.
      }
    }
    const list = Object.assign([...files], {
      item: (index: number) => files[index] ?? null,
    });
    const items = [
      ...files.map((file) => ({
        kind: "file",
        type: file.type,
        getAsFile: () => file,
        getAsString: () => {},
      })),
      ...(text === undefined
        ? []
        : [
            {
              kind: "string",
              type: "text/plain",
              getAsFile: () => null,
              getAsString: (callback: (value: string) => void) => callback(text),
            },
          ]),
    ];
    const types = [
      ...(files.length > 0 ? ["Files"] : []),
      ...(text === undefined ? [] : ["text/plain"]),
    ];
    return {
      files: list,
      items,
      types,
      dropEffect: "none",
      effectAllowed: "all",
      getData: (type: string) => (type === "text/plain" || type === "text" ? (text ?? "") : ""),
      setData: () => {},
      clearData: () => {},
      setDragImage: () => {},
    } as unknown as DataTransfer;
  };

  /** An event of `type` carrying `field` (`clipboardData`, `dataTransfer`) as a browser's does. */
  const fireCarrying = (
    target: EventTarget,
    type: string,
    Kind: EventKind,
    field: "clipboardData" | "dataTransfer",
    transfer: DataTransfer,
  ) => {
    const event = new Kind(type, { bubbles: true, cancelable: true, composed: true });
    Object.defineProperty(event, field, { value: transfer, configurable: true });
    return target.dispatchEvent(event);
  };

  /** A keydown whose legacy `keyCode` is `keyCode`, as an input method sends it. */
  const fireKeyCode = (target: EventTarget, init: EventInit, keyCode: number) => {
    const event = new view.KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      composed: true,
      ...init,
      keyCode,
    } as KeyboardEventInit);
    if (event.keyCode !== keyCode) Object.defineProperty(event, "keyCode", { value: keyCode });
    if (event.which !== keyCode) Object.defineProperty(event, "which", { value: keyCode });
    return target.dispatchEvent(event);
  };

  /*
   * A test DOM such as jsdom has no style sheet that turns `dir` into the `direction` property:
   * where the engine does not, the driver makes `getComputedStyle` read an element's `direction`
   * from its nearest `dir`, as a browser's would, for as long as the fixture is mounted.
   */
  const teachDirection = (): (() => void) | undefined => {
    const probe = document.createElement("div");
    probe.setAttribute("dir", "rtl");
    const inner = document.createElement("span");
    probe.append(inner);
    document.body.append(probe);
    const derived = view.getComputedStyle(inner).direction === "rtl";
    probe.remove();
    if (derived) return undefined;
    const original = view.getComputedStyle;
    const taught = function (this: unknown, element: Element, pseudo?: string | null) {
      const style = original.call(view, element, pseudo);
      if (style.direction === "") {
        const nearest = element.closest?.("[dir]")?.getAttribute("dir")?.toLowerCase();
        const direction = nearest === "rtl" ? "rtl" : "ltr";
        Object.defineProperty(style, "direction", { value: direction, configurable: true });
        const read = style.getPropertyValue.bind(style);
        Object.defineProperty(style, "getPropertyValue", {
          configurable: true,
          value: (property: string) => (property === "direction" ? direction : read(property)),
        });
      }
      return style;
    } as typeof view.getComputedStyle;
    view.getComputedStyle = taught;
    return () => {
      if (view.getComputedStyle === taught) view.getComputedStyle = original;
    };
  };

  /** Gives a file input `files`, as the chooser does when it closes, and says so. */
  const choose = (input: HTMLInputElement, files: readonly File[]) => {
    const list = transferOf(files).files;
    try {
      input.files = list;
    } catch {
      // Not a real FileList (a test DOM): the input holds the stand-in itself.
    }
    const held = Array.from(input.files ?? []);
    if (held.length !== files.length || held.some((file, index) => file !== files[index]))
      Object.defineProperty(input, "files", { configurable: true, get: () => list });
    fire(input, "input", view.Event);
    fire(input, "change", view.Event);
  };

  const nextFrame = () =>
    new Promise<void>((resolve) => {
      if (typeof view.requestAnimationFrame === "function")
        view.requestAnimationFrame(() => resolve());
      else setTimeout(resolve, 16);
    });

  const scope = () => document.body;

  const single = (role: string, query: RoleQuery, found: Element[]) => {
    if (found.length > 1)
      throw new Error(
        `Expected one ${role}${query.name === undefined ? "" : ` named ${String(query.name)}`} in the accessibility tree, found ${found.length}: ${found.map(describe).join(", ")}`,
      );
    return found[0] ?? null;
  };

  const assertAlive = (target: Element) => {
    if (!target.isConnected) throw new Error(`${describe(target)} is no longer in the page`);
  };

  const driver: Driver = {
    runtime: adapter.name,
    async mount(fixture, options = {}) {
      await driver.cleanup();
      pressFocusKind = options.pressFocus ?? driverPressFocus;
      container = document.createElement("div");
      if (options.direction !== undefined) {
        container.setAttribute("dir", options.direction);
        undoDirection = teachDirection();
      }
      document.body.append(container);
      startListening();
      document.addEventListener("focusout", onFocusOut, true);
      const host = container;
      let done: (() => void | Promise<void>) | undefined;
      await adapter.settle(async () => {
        done = await adapter.mount(fixture, host);
      });
      unmount = done;
      await driver.frame();
    },
    async press(key, options = {}) {
      await pressKey(key, platformKeys(options));
    },
    async tab(options = {}) {
      for (let count = 0; count < (options.times ?? 1); count += 1)
        await driver.press("Tab", { shift: options.shift ?? false });
    },
    async type(text) {
      for (const character of text) await driver.press(character);
    },
    async click(target) {
      assertAlive(target);
      await pressPointer(target);
    },
    async clickAt(target, point) {
      assertAlive(target);
      await pressPointer(target, pagePoint(target, point));
    },
    async pointerDown(target) {
      assertAlive(target);
      const at = pagePoint(target, { inline: 0.5, block: 0.5 });
      await pointerDownOn(target, at);
      held = { target, at };
    },
    async pointerUp() {
      if (held === undefined)
        throw new Error("pointerUp() with no button held: call pointerDown first");
      const { target, at } = held;
      held = undefined;
      await pointerUpOn(hovered ?? document.body, target, at);
    },
    pressFocus,
    async hover(target) {
      assertAlive(target);
      await adapter.settle(() => hoverNow(target));
    },
    async unhover() {
      await adapter.settle(() => {
        leaveNow(document.body);
        hovered = undefined;
      });
    },
    async frame() {
      await adapter.settle(nextFrame);
    },
    getByRole(role, query = {}) {
      const found = single(role, query, allByRole(scope(), role, query));
      if (found === null)
        throw new Error(
          `Expected a ${role}${query.name === undefined ? "" : ` named ${String(query.name)}`} in the accessibility tree, found none. Present: ${
            Array.from(
              scope().querySelectorAll("[role], button, input, h1, h2, h3, h4, h5, h6, a[href]"),
            )
              .filter((element) => !isInaccessible(element))
              .map(describe)
              .join(", ") || "nothing"
          }`,
        );
      return found;
    },
    queryByRole(role, query = {}) {
      return single(role, query, allByRole(scope(), role, query));
    },
    getAllByRole(role, query = {}) {
      return allByRole(scope(), role, query);
    },
    focused: focusedElement,
    inspect() {
      if (adapter.inspect === undefined) throw new Error(`${adapter.name} gives no inspect`);
      return adapter.inspect(document);
    },
    active() {
      const focused = focusedElement();
      if (focused === null) return null;
      return activeDescendantOf(focused) ?? focused;
    },
    async compose(text, options = {}) {
      const target = focusedOrBody();
      const field = isTextField(target) && !target.readOnly ? target : undefined;
      const composing = { key: "Enter", code: "Enter", isComposing: true } as EventInit;
      await step(() => {
        fire(target, "compositionstart", view.CompositionEvent ?? view.Event, {
          data: "",
        } as EventInit);
      });
      await step(() => {
        if (field !== undefined) {
          setValue(field, field.value + text);
          edited.add(field);
        }
        fire(target, "input", view.InputEvent ?? view.Event, {
          data: text,
          inputType: "insertCompositionText",
          isComposing: true,
        } as EventInit);
      });
      const end = () =>
        fire(target, "compositionend", view.CompositionEvent ?? view.Event, {
          data: text,
        } as EventInit);
      if (options.endBeforeKeydown) {
        await step(end);
        await step(() => {
          fireKeyCode(target, { ...composing, isComposing: false } as EventInit, 229);
        });
      } else {
        await step(() => {
          fireKeyCode(target, composing, 229);
        });
        await step(end);
      }
    },
    async paste(content) {
      const target = focusedOrBody();
      const text = typeof content === "string" ? content : undefined;
      const files = typeof content === "string" ? [] : content;
      let proceed = true;
      await step(() => {
        proceed = fireCarrying(
          target,
          "paste",
          view.ClipboardEvent ?? view.Event,
          "clipboardData",
          transferOf(files, text),
        );
      });
      if (proceed && text !== undefined && isTextField(target) && !target.readOnly)
        await step(() => {
          // A field at its `maxlength` takes only what fits.
          const fits = text.slice(0, room(target));
          if (fits === "") return;
          setValue(target, target.value + fits);
          edited.add(target);
          fire(target, "input", view.InputEvent ?? view.Event, {
            data: fits,
            inputType: "insertFromPaste",
          } as EventInit);
        });
    },
    async drop(target, files) {
      assertAlive(target);
      const transfer = transferOf(files);
      const drag = view.DragEvent ?? view.MouseEvent;
      let accepted = false;
      await step(() => {
        fireCarrying(target, "dragenter", drag, "dataTransfer", transfer);
      });
      await step(() => {
        accepted = !fireCarrying(target, "dragover", drag, "dataTransfer", transfer);
      });
      await step(() => {
        fireCarrying(target, accepted ? "drop" : "dragleave", drag, "dataTransfer", transfer);
      });
    },
    inlinePosition(element, within) {
      assertAlive(element);
      assertAlive(within);
      const frame = within.getBoundingClientRect();
      if (frame.width === 0) return undefined;
      const box = element.getBoundingClientRect();
      const centre = box.left + box.width / 2;
      const rtl = view.getComputedStyle(within).direction === "rtl";
      return (rtl ? frame.right - centre : centre - frame.left) / frame.width;
    },
    async scrollTo(element, distanceFromEnd) {
      assertAlive(element);
      const scroller = element as HTMLElement;
      const reversed = view.getComputedStyle(scroller).flexDirection === "column-reverse";
      const top = reversed
        ? -distanceFromEnd
        : scroller.scrollHeight - scroller.clientHeight - distanceFromEnd;
      await step(() => {
        scroller.scrollTop = top;
        // A test DOM lays nothing out and keeps scrollTop at 0: the element remembers it itself.
        if (scroller.scrollTop !== top) {
          let held = top;
          Object.defineProperty(scroller, "scrollTop", {
            configurable: true,
            get: () => held,
            set: (value: number) => {
              held = value;
            },
          });
        }
        scroller.dispatchEvent(new view.Event("scroll", { bubbles: false, cancelable: false }));
      });
    },
    announcements(options = {}) {
      if (listening !== undefined) {
        listening.takeRecords();
        listen();
      }
      return heard
        .filter((entry) => options.priority === undefined || entry.priority === options.priority)
        .map((entry) => entry.text);
    },
    spoken(options = {}) {
      if (listening !== undefined) {
        listening.takeRecords();
        listen();
      }
      return spokenHeard
        .filter((entry) => options.priority === undefined || entry.priority === options.priority)
        .map((entry) => entry.text);
    },
    async chooseFiles(files, open) {
      let opened: HTMLInputElement | undefined;
      // The chooser opens on the file input's activation: a click a user's action sets off, the
      // input's own or one sent to it (a label's, or a script's `input.click()`).
      const onClick = (event: Event) => {
        const target = event.target as Element | null;
        if (target?.localName !== "input" || (target as HTMLInputElement).type !== "file") return;
        if ((target as HTMLInputElement).disabled) return;
        opened = target as HTMLInputElement;
        event.preventDefault();
      };
      document.addEventListener("click", onClick, true);
      try {
        await open();
      } finally {
        document.removeEventListener("click", onClick, true);
      }
      const input = opened;
      if (input === undefined)
        throw new Error("The action opened no file chooser: no file input was activated");
      await step(() => choose(input, files));
    },
    async selectOption(target, option) {
      assertAlive(target);
      if (target.localName !== "select")
        throw new Error(`${describe(target)} is not a native select`);
      const select = target as HTMLSelectElement;
      const chosen = Array.from(select.options).find((each) => nameOf(each) === option);
      if (chosen === undefined || chosen.disabled || disabled(select))
        throw new Error(`${describe(target)} offers no enabled option "${option}"`);
      await pressPointer(select);
      if (chosen.selected) return;
      await step(() => {
        chosen.selected = true;
        fire(select, "input", view.Event);
        fire(select, "change", view.Event);
      });
    },
    async advance(ms) {
      const clock = adapter.advance;
      if (clock === undefined)
        throw new Error(
          `The ${adapter.name} runtime's adapter has no clock: give its RuntimeAdapter an advance(ms) (fake timers) to run a scenario that waits`,
        );
      await adapter.settle(() => clock.call(adapter, ms));
    },
    async cleanup() {
      stopListening();
      document.removeEventListener("focusout", onFocusOut, true);
      const done = unmount;
      unmount = undefined;
      hovered = undefined;
      held = undefined;
      if (done) await adapter.settle(done);
      container?.remove();
      container = undefined;
      undoDirection?.();
      undoDirection = undefined;
      // Whatever the runtime left focused goes back to the page.
      if (document.activeElement && document.activeElement !== document.body)
        (document.activeElement as HTMLElement).blur?.();
    },
  };
  return driver;
}
