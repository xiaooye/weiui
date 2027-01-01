/*
 * Where a page's toasts are rendered, and its own live regions (`live.ts`): one element, made here
 * on first use. While a modal `<dialog>` is in the top layer the browser makes everything outside
 * it inert: a toast behind its backdrop can neither be pressed nor is it read out. So this element
 * goes into the modal on top, and back to the page as that one closes. In a modal it is a popover:
 * above the dialog, and out of what the dialog clips and moves.
 *
 * Nothing else on the page is moved. What a runtime renders into the element stays its own.
 */

/** Marks the element, so that another copy of WeiUI on the page finds it. */
const HOST_ATTRIBUTE = "data-wui-toast-host";
/** Elements' mark of what the page's author did not write: a custom element leaves it alone. */
const GENERATED_ATTRIBUTE = "data-wui-generated";

/**
 * The element takes no room and shows nothing of its own, as a popover either, whose look the
 * browser's stylesheet sets: with its `display: none` until it is shown, the toasts in it would come
 * in again. Not `position: fixed`, which would hold the toasts' `z-index` inside it. Its own style,
 * as it is needed without WeiUI's CSS too, written through the CSSOM.
 */
const HOST_STYLE =
  "display:block;position:absolute;inset:auto;inline-size:0;block-size:0;margin:0;border:0;padding:0;overflow:visible;background:none;color:inherit";

interface ToastHost {
  element?: HTMLElement;
  /** The modals open in the top layer, the one on top last. */
  readonly modals: HTMLElement[];
  /** Told each time one takes the toasts in or lets them go. */
  readonly listeners: Set<() => void>;
}

const hosts = new WeakMap<Document, ToastHost>();

function hostOf(document: Document): ToastHost {
  let host = hosts.get(document);
  if (host === undefined) {
    host = { modals: [], listeners: new Set() };
    hosts.set(document, host);
  }
  host.element ??= document.querySelector?.<HTMLElement>(`[${HOST_ATTRIBUTE}]`) ?? undefined;
  return host;
}

/** Puts the element, once there is one, at the end of the modal on top, or else of the page. */
function place(document: Document, { element, modals }: ToastHost): void {
  if (element === undefined) return;
  // Not one a runtime took off the page before it closes it, nor one opened inside a toast.
  const modal = modals.filter((each) => each.isConnected && !element.contains(each)).pop();
  const parent = modal ?? document.body;
  if (element.parentNode !== parent) {
    // Where the browser can move it, focus in it stays and what is animated goes on.
    if (typeof parent.moveBefore === "function" && element.isConnected)
      parent.moveBefore(element, null);
    else {
      // Taken out and put in again, a toast would lose focus unheard, and wait for it to leave.
      const focused = document.activeElement as HTMLElement | null;
      if (focused && element.contains(focused)) focused.blur();
      parent.appendChild(element);
    }
  }
  // Shown anew each time, so that it is above a modal that opened since.
  element.removeAttribute("popover");
  if (modal === undefined || typeof element.showPopover !== "function") return;
  element.setAttribute("popover", "manual");
  element.showPopover();
}

/**
 * The element `document`'s toasts are rendered into. It is on the page from here on, wherever a
 * modal needs it: a runtime renders its toasts into it (`toastPlace`) and leaves its place alone.
 */
export function toastHost(document: Document): HTMLElement {
  const host = hostOf(document);
  if (host.element === undefined) {
    host.element = document.createElement("div");
    host.element.setAttribute(HOST_ATTRIBUTE, "");
    host.element.setAttribute(GENERATED_ATTRIBUTE, "");
    host.element.style.cssText = HOST_STYLE;
  }
  if (!host.element.isConnected) place(document, host);
  return host.element;
}

/**
 * Places the element again, with toasts in it. Taken out and put in, each of their animations starts
 * over: one that had ended (a toast had come in) is ended again before it is seen.
 */
function move(document: Document, host: ToastHost): void {
  const animations = () => host.element?.getAnimations?.({ subtree: true }) ?? [];
  const animated = ({ effect }: Animation) => (effect as KeyframeEffect | null)?.target;
  const running = new Set(animations().map(animated));
  place(document, host);
  for (const each of animations())
    if (!running.has(animated(each)) && Number.isFinite(each.effect?.getComputedTiming().endTime))
      each.finish();
  for (const listener of host.listeners) listener();
}

/** Calls `listener` as a modal takes the toasts in or lets them go. Returns what stops it. */
export function watchToastHost(document: Document, listener: () => void): () => void {
  const { listeners } = hostOf(document);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether `node` is in the toasts that `container`, an open modal, holds. */
export function inToasts(container: Element, node: unknown): boolean {
  const host = (node as Partial<Element> | null)?.closest?.(`[${HOST_ATTRIBUTE}]`) ?? null;
  return host !== null && container.contains(host);
}

/**
 * Keeps the toasts in `modal`, a `<dialog>` just shown with `showModal()`, while it is the one on
 * top. Returns what lets them go, for the dialog to call before it closes.
 */
export function holdToasts(modal: HTMLElement): () => void {
  const document = modal.ownerDocument;
  const host = hostOf(document);
  host.modals.push(modal);
  move(document, host);
  return () => {
    const at = host.modals.lastIndexOf(modal);
    if (at < 0) return;
    host.modals.splice(at, 1);
    move(document, host);
  };
}
