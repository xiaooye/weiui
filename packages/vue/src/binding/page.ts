/*
 * What only the page can do — listen to the whole document, move focus — bound to a component's
 * life. Every one of these runs after the component is on the page, never on the server.
 */
import {
  enterOverlay,
  focusableElements,
  focusFirst,
  focusOrigin,
  notePresses,
  type OverlayEntry,
  partSelector,
  returnFocus,
  toastPlace,
  trapFocus as trapTab,
  type WeiUIEvent,
  watchFormReset,
  watchOutsidePress,
} from "@weiui/core";
import {
  computed,
  getCurrentInstance,
  type InjectionKey,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onScopeDispose,
  onUpdated,
  provide,
  type ShallowRef,
  shallowRef,
  watch,
  watchPostEffect,
} from "vue";

type MaybeElement = HTMLElement | null | undefined;

/**
 * Keeps Tab and Shift+Tab among the focusable elements of `container` (Core's `trapFocus`): a
 * modal's keydown. A Tab inside a modal nested in it is that modal's to keep.
 */
export function trapFocus(event: Event, container: MaybeElement): void {
  trapTab(event as KeyboardEvent, container);
}

/** While `active()` holds, once mounted, `start` runs; what it returns undoes it. */
export function whileActive(active: () => boolean, start: () => () => void): void {
  // A blur can commit a value between pointerdown and pointerup. Keep the pending
  // outside press alive when the controller updates but the overlay stays open.
  const enabled = computed(active);
  watchPostEffect((onCleanup) => {
    if (enabled.value) onCleanup(start());
  });
}

/** The open overlay a component is rendered inside: its place on Core's stack while open. */
interface OverlayHolder {
  current: OverlayEntry | null;
}

const OVERLAY: InjectionKey<OverlayHolder> = Symbol("WeiUI overlay");

/**
 * While `active()`, puts the content on Core's stack of open overlays (`enterOverlay`) and
 * watches the page for a press outside it (`watchOutsidePress`), reporting each one to Core,
 * which decides whether it closes. Of several overlays open at once only the topmost hears a
 * press, and a press in an overlay opened inside this one — the component tree says which, where
 * the page may not — is not outside it. `inside()` is the content first, then the component's own
 * parts beside it (a trigger, a field), the first of them what it is opened from.
 */
export function useOutsidePress(
  inside: () => readonly MaybeElement[],
  target: { interactOutside(event?: WeiUIEvent, ask?: () => void): void },
  active: () => boolean,
  /** The consumer's callback, asked first: `preventDefault()` on its event keeps the overlay open. */
  ask?: () => ((event: MouseEvent) => void) | undefined,
): void {
  const parent = inject(OVERLAY, null);
  const own: OverlayHolder = { current: null };
  provide(OVERLAY, own);
  whileActive(active, () => {
    const overlay = enterOverlay(document, {
      content: () => inside()[0] ?? null,
      owner: inside()[1] ?? null,
      parent: parent === null ? undefined : () => parent.current,
    });
    own.current = overlay;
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
      if (own.current === overlay) own.current = null;
    };
  });
}

/**
 * While `active()`, each scroll of anything the content is not in goes to `scrolled` (a popover's
 * `scrollOutside`). Scroll events do not bubble: a capturing listener hears every scroller's.
 * (Added 2026-12-17.)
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
 * Shows an element as an overlay, and gives back what takes it out again: Core's `showOverlay`
 * with the part's options, or `showUnanchoredOverlay` for one placed against nothing. The
 * component names which, so that a dialog brings no placement with it.
 */
export type ShowLayer = (content: HTMLElement) => () => void;

/**
 * While `open()` and mounted, shows `content` as an overlay — in the top layer and anchored
 * where the browser can — for an overlay that moves no focus. One that does says so to
 * `useFocusMoves` (`layer`), which shows it between noting focus and moving it.
 */
export function useOverlayLayer(
  open: () => boolean,
  content: () => MaybeElement,
  show: ShowLayer,
): void {
  const visible = computed(open);
  watchPostEffect((onCleanup) => {
    const element = content();
    if (visible.value && element) onCleanup(show(element));
  });
}

/**
 * Where Core has the page's toasts shown (`toastPlace`): the element a toaster moves to, which an
 * open modal takes in. `undefined` until it is on the page, and where it stays as written.
 */
export function useToastPlace(): Readonly<ShallowRef<HTMLElement | undefined>> {
  const place = shallowRef<HTMLElement>();
  const instance = getCurrentInstance();
  onMounted(() => {
    place.value = toastPlace(instance?.proxy?.$el as Element);
  });
  return place;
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
  layer?: ShowLayer;
  /** Asked before focus moves in, with a cancelable event: `preventDefault()` keeps focus where it is. */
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

/** Moves focus into an overlay as it opens, and back out as it closes. */
export function useFocusMoves(moves: FocusMoves): void {
  let was = false;
  let before: MaybeElement;
  let shown: MaybeElement;
  let hide: (() => void) | undefined;
  // The press that opens it comes before it opens: heard from the start (Core's `notePresses`).
  let unnote: (() => void) | undefined;
  onMounted(() => {
    unnote = notePresses();
  });
  watchPostEffect(() => {
    const open = moves.open();
    const content = moves.content();
    if (open && content) shown = content;
    if (open === was) return;
    was = open;
    if (open) {
      before = focusOrigin(content);
      if (moves.layer && content) hide = moves.layer(content);
      if (moves.enter === false || !content || !allowed(moves.askEnter?.(), "openautofocus"))
        return;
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
  onScopeDispose(() => {
    hide?.();
    unnote?.();
  });
}

/**
 * Keeps DOM properties of an element in step with what `properties()` says — after every render
 * that changes them, and after each `change` the browser makes on its own (a native checkbox
 * toggles itself, even where the owner holds its state and keeps it).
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
  watchPostEffect(write);
  watchPostEffect((onCleanup) => {
    const target = element();
    if (!target) return;
    const changed = () => void nextTick(write);
    target.addEventListener("change", changed);
    onCleanup(() => target.removeEventListener("change", changed));
  });
}

/**
 * Calls `reset` when the form the element belongs to is reset — before the browser resets its
 * controls — unless a listener before it cancelled the reset.
 */
export function useFormReset(element: () => MaybeElement, reset: () => void): void {
  watchPostEffect((onCleanup) => onCleanup(watchFormReset(element(), reset)));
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
  watchPostEffect(() => {
    track();
    const element = content();
    if (!open() || !element) return;
    (element.querySelector<HTMLElement>(highlighted) ?? element).focus();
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

/** Once mounted, and each time `value()` changes, `sync(value)`: Core told what it cannot read. */
export function useSync<Value>(value: () => Value, sync: (value: Value) => unknown): void {
  // What a sync gives back, if a function, undoes it: before the next, and as the part goes.
  let undo: (() => void) | undefined;
  const run = (now: Value) => {
    undo?.();
    const given = sync(now);
    undo = typeof given === "function" ? (given as () => void) : undefined;
  };
  watch(value, run, { immediate: false, flush: "post" });
  onMounted(() => run(value()));
  onBeforeUnmount(() => undo?.());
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
 * Measures `element` after every render of the component (and, with `resize`, as its box
 * changes) while `while` holds, hands the reading to the controller (`into`), and writes the
 * style its answer gives straight onto the element.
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
  const measure = () => {
    const target = element();
    if (!target || options.while?.() === false) return;
    const answer = options.into(read(target, kind));
    for (const [name, value] of Object.entries(options.style?.(answer) ?? {}))
      if (value === undefined) target.style.removeProperty(name);
      else target.style.setProperty(name, String(value));
  };
  onMounted(measure);
  onUpdated(measure);
  if (options.resize)
    watchPostEffect((onCleanup) => {
      const target = element();
      if (!target || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(target);
      onCleanup(() => observer.disconnect());
    });
}

/**
 * After each render in which `when()` holds, focus goes into `element`: `apply` moves it (a
 * controller's `applyFocus`), or names what to focus; else the element itself takes it.
 */
export function useFocusApply(
  when: () => boolean,
  element: () => MaybeElement,
  how: {
    call?: (element: HTMLElement) => void;
    target?: () => MaybeElement | string | undefined;
  } = {},
): void {
  const run = () => {
    const target = element();
    if (!target || !when()) return;
    if (how.call) how.call(target);
    else if (how.target) focusTarget(how.target());
    else target.focus();
  };
  watchPostEffect(run);
  onUpdated(run);
}

function focusTarget(target: MaybeElement | string | undefined): void {
  const element = typeof target === "string" ? document.getElementById(target) : target;
  element?.focus();
}

/**
 * Once the page has rendered what this change caused, focus goes to `target`: an element, or
 * the ID of one. Nothing happens for nothing, or for an element not on the page.
 */
export function focusAfterRender(target: MaybeElement | string | undefined): void {
  void nextTick().then(() => focusTarget(target));
}
