/*
 * What only the page can do — listen to the whole document, move focus, show the top layer —
 * bound to a component's life: one implementation of each page behavior a blueprint names. Each
 * is an effect (or an attachment), so none of it runs on the server.
 */
import {
  enterOverlay,
  focusableElements,
  focusFirst,
  focusOrigin,
  layerSupport,
  notePresses,
  type OverlayOptions,
  partSelector,
  returnFocus,
  type WeiUIEvent,
  watchFormReset,
  watchOutsidePress,
} from "@weiui/core";
import { tick, untrack } from "svelte";

type MaybeElement = HTMLElement | null | undefined;

/** While `active()` holds, once mounted, `start` runs; what it returns undoes it. */
export function whileActive(active: () => boolean, start: () => () => void): void {
  // A blur can commit a value between pointerdown and pointerup. Keep the pending
  // outside press alive when the controller updates but the overlay stays open.
  const enabled = $derived(active());
  $effect(() => {
    if (enabled) return untrack(start);
  });
}

/**
 * While `active()`, reports every press outside the elements `inside()` names (the content first)
 * to Core, which decides whether it closes. The overlay is on the page's stack of open overlays
 * meanwhile, so that of several open at once only the topmost answers a press.
 */
export function useOutsidePress(
  inside: () => readonly MaybeElement[],
  target: { interactOutside(event?: WeiUIEvent, ask?: () => void): void },
  active: () => boolean,
  /** The consumer's callback, asked first: `preventDefault()` on its event keeps the overlay open. */
  ask?: () => ((event: MouseEvent) => void) | undefined,
): void {
  whileActive(active, () => {
    const overlay = enterOverlay(document, {
      content: () => inside()[0],
      owner: inside()[1] ?? null,
    });
    const stop = watchOutsidePress(document, {
      activation: "release",
      inside,
      overlay,
      onPress: (event) => {
        const consumer = ask?.();
        if (consumer === undefined) return target.interactOutside(event);
        const outside = new Event("interactoutside", { cancelable: true });
        Object.defineProperty(outside, "target", { value: event.target });
        target.interactOutside(outside, () => consumer(outside as unknown as MouseEvent));
      },
    });
    return () => {
      stop();
      overlay.leave();
    };
  });
}

/**
 * While `active()`, each scroll of anything `content` is not in calls `scrolled`: an anchored
 * overlay whose trigger moved with it.
 */
export function useScrollOutside(
  content: () => MaybeElement,
  scrolled: () => void,
  active: () => boolean,
): void {
  whileActive(active, () => {
    const heard = (event: Event) => {
      if (event.target instanceof Node && content()?.contains(event.target)) return;
      scrolled();
    };
    document.addEventListener("scroll", heard, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", heard, { capture: true });
  });
}

/**
 * Whether the consumer lets its content close, as of an Escape: asked with a cancelable
 * `KeyboardEvent`, `preventDefault()` keeps it open. Asked for the browser's requests to close as
 * well (Android's back).
 */
export function allowsEscape(
  onEscapeKeyDown: ((event: KeyboardEvent) => void) | undefined,
): boolean {
  if (onEscapeKeyDown === undefined) return true;
  const asked = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  onEscapeKeyDown(asked);
  return !asked.defaultPrevented;
}

/** The consumer's `onEscapeKeyDown`, in the form Core's content props take. */
export function askOnEscape(
  onEscapeKeyDown: ((event: KeyboardEvent) => void) | undefined,
): ((event: WeiUIEvent) => void) | undefined {
  if (onEscapeKeyDown === undefined) return undefined;
  return (event) => {
    if (!allowsEscape(onEscapeKeyDown)) event.preventDefault?.();
  };
}

/**
 * Shows an element as an overlay, and gives back what takes it out again: Core's `showOverlay`,
 * or `showUnanchoredOverlay` for one placed against nothing. The component names which, so that
 * a dialog brings no placement with it.
 */
export type ShowLayer = (content: HTMLElement, options: OverlayOptions) => () => void;

/**
 * While `open()` and mounted, shows `content` as an overlay — in the top layer and anchored
 * where the browser can — for an overlay that moves no focus. One that does says so to
 * `useFocusMoves` (`layer`), which shows it between noting focus and moving it.
 */
export function useOverlayLayer(
  open: () => boolean,
  content: () => MaybeElement,
  options: () => OverlayOptions,
  show: ShowLayer,
): void {
  const visible = $derived(open());
  $effect(() => {
    const element = content();
    if (!visible || !element) return;
    const shown = options();
    return untrack(() => show(element, shown));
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
  layer?: () => OverlayOptions;
  /** What shows it, when it has a `layer`. */
  show?: ShowLayer;
  /** Asked before focus moves in, with a cancelable event: `preventDefault()` leaves it alone. */
  askEnter?: () => ((event: Event) => void) | undefined;
  /** Asked before focus moves back, with a cancelable event: `preventDefault()` leaves it alone. */
  askBack?: () => ((event: Event) => void) | undefined;
}

/** Whether the consumer lets a step happen: asked with a cancelable event, it refuses with `preventDefault()`. */
function allowed(ask: ((event: Event) => void) | undefined, type: string): boolean {
  if (ask === undefined) return true;
  const event = new Event(type, { cancelable: true });
  ask(event);
  return !event.defaultPrevented;
}

/** Moves focus into an overlay as it opens, and back out as it closes. */
export function useFocusMoves(moves: FocusMoves): void {
  let was = false;
  let before: MaybeElement;
  let shown: MaybeElement;
  let hide: (() => void) | undefined;
  // The press that opens it comes before it opens: heard from the start (Core's `notePresses`).
  $effect(() => notePresses());
  $effect(() => {
    const open = moves.open();
    const content = moves.content();
    untrack(() => {
      // Open, but not on the page yet: this runs again once it is.
      if (open && !content) return;
      if (open) shown = content;
      if (open === was) return;
      was = open;
      if (open && content) {
        before = focusOrigin(content);
        if (moves.layer && moves.show) hide = moves.show(content, moves.layer());
        if (moves.enter === false || !allowed(moves.askEnter?.(), "openautofocus")) return;
        if (!focusFirst(focusableElements(content))) content.focus();
        return;
      }
      hide?.();
      hide = undefined;
      const target = moves.back?.() ?? before;
      before = undefined;
      if (!allowed(moves.askBack?.(), "closeautofocus")) return;
      // Core decides, also whether a press outside has taken focus elsewhere for good.
      returnFocus(shown, target, moves.onlyWhenLost === true);
    });
  });
  $effect(() => () => hide?.());
}

/**
 * Keeps DOM properties of an element in step with what `properties()` says — after every change
 * of them, and after each `change` the browser makes on its own (a native checkbox toggles itself,
 * even where the owner holds its state and keeps it).
 */
export function useDomProperties(
  element: () => MaybeElement,
  properties: () => Readonly<Record<string, unknown>>,
): void {
  const write = () => {
    const target = element() as (HTMLElement & Record<string, unknown>) | null | undefined;
    if (!target) return;
    for (const [name, value] of Object.entries(properties()))
      if (value !== undefined && target[name] !== value) target[name] = value;
  };
  $effect(write);
  $effect(() => {
    const target = element();
    if (!target) return;
    // Heard on the document, once the change has reached every handler on its way up (Svelte's,
    // delegated to the root, among them). A browser runs the microtasks between the handlers of an
    // event the user caused: a write scheduled from the element itself would come before the
    // component heard of the change, and put back what the user had just done.
    const page = target.ownerDocument;
    const changed = (event: Event) => {
      if (event.target === target) void tick().then(() => untrack(write));
    };
    page.addEventListener("change", changed);
    return () => page.removeEventListener("change", changed);
  });
}

/**
 * Calls `reset` when the form the element belongs to is reset — before the browser resets its
 * controls — unless a listener before it cancelled the reset.
 */
export function useFormReset(element: () => MaybeElement, reset: () => void): void {
  $effect(() => {
    const target = element();
    return untrack(() => watchFormReset(target, reset));
  });
}

/** While `active()`, every key pressed anywhere on the page goes to `pressed`. */
export function useDocumentKeys(
  active: () => boolean,
  pressed: (event: KeyboardEvent) => void,
): void {
  whileActive(active, () => {
    window.addEventListener("keydown", pressed);
    return () => window.removeEventListener("keydown", pressed);
  });
}

/**
 * While `open()`, focus follows the highlighted item of `component` in `content` — to the item
 * Core marks `data-highlighted`, or to the content itself while none is. `track` reads what
 * changes the highlight, for the effect to run again.
 */
export function useFocusFollowsHighlight(
  open: () => boolean,
  content: () => MaybeElement,
  component: string,
  track: () => unknown,
): void {
  const highlighted = `${partSelector(component, "item")}[data-highlighted]`;
  $effect(() => {
    track();
    const element = content();
    if (!open() || !element) return;
    untrack(() => (element.querySelector<HTMLElement>(highlighted) ?? element).focus());
  });
}

/** A keydown listener: Tab leaves as if from `from()` (the trigger), not from what is about to go. */
export function tabFrom(from: () => MaybeElement): (event: Event) => void {
  return (event) => {
    if ((event as KeyboardEvent).key !== "Tab") return;
    from()?.focus();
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

/**
 * Empties a native text input as a typed deletion would: its value, then its `input` and
 * `change` events, which its owner and Core hear; then focus goes back in it.
 */
export function clearInput(element: MaybeElement): void {
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) return;
  const prototype = Object.getPrototypeOf(element) as HTMLInputElement;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, "");
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  element.focus();
}

/**
 * Once on the page, and each time `value()` changes, `sync(value)`: Core told what it cannot read.
 * What a sync gives back, if a function, undoes it: before the next, and as the part goes.
 */
export function useSync<Value>(value: () => Value, sync: (value: Value) => unknown): void {
  let undo: (() => void) | undefined;
  $effect(() => {
    const current = value();
    untrack(() => {
      undo?.();
      const given = sync(current);
      undo = typeof given === "function" ? (given as () => void) : undefined;
    });
  });
  $effect(() => () => undo?.());
}

/**
 * Whether the browser shows an overlay in the top layer (a modal one, with `modal()`): known
 * once on the page, so the server, and hydration, render the fallback. `known` turns true once
 * the page has taken it in: an overlay that moves then (off the fallback's place) has moved.
 */
export function useTopLayer(modal: () => boolean): {
  readonly current: boolean;
  readonly known: boolean;
} {
  let native = $state(false);
  let known = $state(false);
  $effect(() => {
    const support = layerSupport(document);
    native = modal() ? support.modal : support.popover;
    // Known once the page has taken that in: an overlay moved off the fallback's place is moved.
    void tick().then(() => {
      known = true;
    });
  });
  return {
    get current() {
      return native;
    },
    get known() {
      return known;
    },
  };
}

/**
 * An attachment that moves its element to the end of the element `to` selects (the page's `body`),
 * or gives for it (Core's `toastPlace`), and back where it was once `to` is `undefined`: an
 * overlay's fallback where the browser has no top layer. The element must be the only node of its
 * block.
 */
export function portal(to: string | ((element: Element) => Element | undefined) | undefined) {
  return (element: Element) => {
    if (to === undefined) return;
    const host = typeof to === "string" ? element.ownerDocument.querySelector(to) : to(element);
    if (!host) return;
    const mark = element.ownerDocument.createComment("");
    element.before(mark);
    host.append(element);
    // Svelte removes a block by its own nodes, which the element is, and a component by its
    // place, which the mark is: whichever went, the other goes too. Neither gone, it moves back.
    return () => {
      if (!element.isConnected) mark.remove();
      else if (!mark.isConnected) element.remove();
      else mark.replaceWith(element);
    };
  };
}

/**
 * While `active()` holds, once on the page, `run` is done; a function it gives back is called as
 * `active()` stops holding, or the component goes. Only a change of whether it holds starts and
 * stops it again, not one of what `run` reads.
 */
export function whileOn(active: () => unknown, run: () => unknown): void {
  const holds = $derived(Boolean(active()));
  $effect(() => {
    if (!holds) return;
    return untrack(() => {
      const given = run();
      return typeof given === "function" ? (given as () => void) : undefined;
    });
  });
}

/** Each time `value()` turns from not holding to holding, once on the page, `run` is done. */
export function onRise(value: () => unknown, run: () => void): void {
  let before: boolean | undefined;
  $effect(() => {
    const now = Boolean(value());
    if (before === false && now) untrack(run);
    before = now;
  });
}

/** Once the part is on the page, `run` is done. */
export function onPage(run: () => void): void {
  $effect(() => untrack(run));
}

/**
 * After each render of what is inside `within()` (the part's element: its content changed), and
 * once on the page, `run` is done: a part that reads what it rendered (a label's text).
 */
export function afterRender(within: () => MaybeElement, run: () => void): void {
  $effect(() => {
    const element = within();
    untrack(run);
    if (!element || typeof MutationObserver !== "function") return;
    const observer = new MutationObserver(() => untrack(run));
    observer.observe(element, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  });
}

function focusTarget(target: MaybeElement | string | undefined): void {
  const element = typeof target === "string" ? document.getElementById(target) : target;
  element?.focus();
}

/**
 * Once the page has rendered what this change caused, focus goes to `target`: an element, or the
 * ID of one; nothing when it is nothing or not on the page.
 */
export function focusAfterRender(target: MaybeElement | string | undefined): void {
  void tick().then(() => focusTarget(target));
}

/** Opens the file chooser of a native file input: its activation, as a click on it is. */
export function openFilePicker(element: MaybeElement): void {
  if (element instanceof HTMLInputElement && element.type === "file") element.click();
}

/**
 * Puts `files` in a native file input, so its form submits them, where the page can build a file
 * list (`DataTransfer`). The input's own `change` is not sent: nothing was chosen.
 */
export function setFiles(element: MaybeElement, files: readonly unknown[]): void {
  if (!(element instanceof HTMLInputElement) || typeof DataTransfer !== "function") return;
  const transfer = new DataTransfer();
  for (const file of files) if (file instanceof File) transfer.items.add(file);
  element.files = transfer.files;
}

/** Carries out a controller's scroll instruction (`{ top }`, or `{ to: "end" }`) on an element. */
export function scrollBy(
  element: MaybeElement,
  instruction: { readonly top?: number; readonly to?: "end" } | null | undefined,
): void {
  if (!element || !instruction) return;
  if (instruction.to === "end") element.scrollTop = element.scrollHeight;
  else if (instruction.top !== undefined) element.scrollTop = instruction.top;
}

/** What the page reads of an element for its controller (`measure` in a blueprint). */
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

/**
 * Measures `element` once on the page, and again as what it shows changes — typed text, content
 * rendered into it, and (with `resize`) its box — while `while` holds; hands the reading to the
 * controller (`into`), and writes the style its answer gives straight onto the element.
 */
export function useMeasure<Kind extends keyof Readings, Answer>(
  element: () => MaybeElement,
  kind: Kind,
  options: {
    into: (reading: Readings[Kind]) => Answer;
    while?: () => boolean;
    resize?: boolean;
    style?: (measured: Answer) => Readonly<Record<string, string | number | undefined>>;
  },
): void {
  const measure = (target: HTMLElement) =>
    untrack(() => {
      if (options.while?.() === false) return;
      const answer = options.into(read(target, kind));
      for (const [name, value] of Object.entries(options.style?.(answer) ?? {}))
        if (value === undefined) target.style.removeProperty(name);
        else target.style.setProperty(name, String(value));
    });
  $effect(() => {
    const target = element();
    if (!target) return;
    measure(target);
    const again = () => measure(target);
    target.addEventListener("input", again);
    const mutations =
      typeof MutationObserver === "function" ? new MutationObserver(again) : undefined;
    mutations?.observe(target, { childList: true, subtree: true, characterData: true });
    const resize =
      options.resize && typeof ResizeObserver === "function"
        ? new ResizeObserver(again)
        : undefined;
    resize?.observe(target);
    return () => {
      target.removeEventListener("input", again);
      mutations?.disconnect();
      resize?.disconnect();
    };
  });
}

/**
 * While `when()` holds, after each change, focus goes into the part: `call` is handed its element
 * and moves focus itself; else `target()` (an element, or an ID) is focused; else the element.
 */
export function useFocusApply(
  when: () => boolean,
  element: () => MaybeElement,
  how: {
    call?: (element: HTMLElement) => void;
    target?: () => MaybeElement | string | undefined;
  } = {},
): void {
  $effect(() => {
    const target = element();
    if (!target || !when()) return;
    const goal = how.target?.();
    untrack(() => {
      if (how.call) how.call(target);
      else if (how.target) focusTarget(goal);
      else target.focus();
    });
  });
}
