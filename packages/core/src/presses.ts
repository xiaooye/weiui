/*
 * The last press on each document, until a key follows it: an overlay that opens on one gives focus
 * back there, and focus a script moves after one shows no ring.
 */
import { listen } from "./listen";

/** The last press on each document `notePresses` watches, and how many watch it. */
interface Presses {
  /** What the last press landed on; `null` once a key was pressed after it. */
  target: Element | null;
  /** Whether a pointer made it: the `click` a key or an assistive technology sends has none. */
  pointed: boolean;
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
      if (!record) return;
      record.target = typeof target?.closest === "function" ? (target as Element) : null;
      if (event.type === "pointerdown") record.pointed = true;
    };
    const key = () => {
      if (!record) return;
      record.target = null;
      record.pointed = false;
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
      pointed: false,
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

/** What the last press on `document` landed on, unless a key was pressed after it. */
export const lastPressed = (document: object) => presses.get(document)?.target ?? undefined;

/** Has what opens next not come from what was pressed: that is gone before it closes. */
export function forgetPress(document: object): void {
  const record = presses.get(document);
  if (record) record.target = null;
}

/** What is typed in shows that it has focus, however it got it. */
const TYPED_IN = "input, textarea, [contenteditable]";

/**
 * Focus given by a script. After a pointer's press it shows no ring. The browser draws one unless
 * the focus before came of a press: not so where a swipe or a long press opened something.
 */
export function giveFocus(
  target: { focus(options?: { preventScroll?: boolean }): void },
  options?: { preventScroll?: boolean },
): void {
  if (options) target.focus(options);
  else target.focus();
  const element = target as Partial<HTMLElement>;
  const document = element.ownerDocument;
  if (!document || !presses.get(document)?.pointed || document.activeElement !== element) return;
  if (element.matches?.(TYPED_IN) !== false || !element.matches(":focus-visible")) return;
  // `focusVisible` says nothing to an element that has focus.
  element.blur?.();
  element.focus?.({ ...options, focusVisible: false });
}
