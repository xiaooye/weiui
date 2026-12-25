/*
 * A dialog that covers the window and leaves the shell's dock in reach: a film, with the player
 * under it. A modal `<dialog>` puts everything but itself out of reach, and the dock with it. This
 * one is not modal: what the browser does for a modal is done here, for the two of them.
 */
import { partSelector } from "./dom";
import { listen } from "./listen";
import { enterOverlay, openOverlays, originOf, returnFocus } from "./overlay";
import { holdToasts } from "./toast-host";

/** The dock that shows in `place`. */
const dockIn = (place: ParentNode | null) =>
  Array.from(place?.querySelectorAll<HTMLElement>(partSelector("app-shell", "dock")) ?? []).find(
    (dock) => dock.getClientRects().length > 0,
  );

const isShellPart = (node: Node): node is Element =>
  (node as Partial<HTMLElement>).dataset?.wuiComponent === "app-shell";

/** The way back of each dock that a dialog on its way out still has. */
const lent = /* @__PURE__ */ new WeakMap<HTMLElement, () => void>();

/**
 * Puts everything in `body` out of reach but `kept`. The page goes on under them: a pane that opens
 * there is out of reach too, and what a runtime says of a part meanwhile counts once this ends.
 * Returns what ends it.
 */
function keepReach(body: HTMLElement, kept: readonly HTMLElement[]): () => void {
  const view = body.ownerDocument.defaultView;
  /** Whether each is out of reach by what the page says of it. */
  const own = new Map<Element, boolean>();
  const holds = (element: Element) => kept.some((each) => element.contains(each));
  const changes =
    view &&
    new view.MutationObserver((records) => {
      // Once for each, however often it changed: the second look would find what the first put there.
      const changed = new Set<Element>();
      for (const { type, target, addedNodes } of records) {
        if (type === "attributes") changed.add(target as Element);
        // What else comes may have opened over the dialog, from the dock.
        else for (const node of addedNodes) if (isShellPart(node)) see(node);
      }
      for (const element of changed) {
        own.set(element, element.hasAttribute("inert"));
        if (!holds(element)) element.toggleAttribute("inert", true);
      }
      changes?.takeRecords();
    });
  const see = (element: Element) => {
    if (own.has(element) || kept.includes(element as HTMLElement)) return;
    const isAround = holds(element);
    own.set(element, element.hasAttribute("inert"));
    element.toggleAttribute("inert", !isAround);
    changes?.observe(element, { attributeFilter: ["inert"], childList: isAround });
    if (isAround) for (const child of element.children) see(child);
  };
  for (const child of body.children) see(child);
  changes?.takeRecords();
  return () => {
    changes?.disconnect();
    for (const [element, isOut] of own) element.toggleAttribute("inert", isOut);
  };
}

/** Shows `dock` over `dialog`, with nothing of its own behind it. Returns what gives it back. */
function lend(dock: HTMLElement, dialog: HTMLElement): () => void {
  const page = dock.ownerDocument;
  const view = page.defaultView;
  const isDark = dialog.classList.contains("dark") && !dock.classList.contains("dark");
  dock.setAttribute("data-lent", "");
  if (isDark) dock.classList.add("dark");
  let releaseToasts = () => {};
  const raise = () => {
    dock.removeAttribute("popover");
    if (typeof dock.showPopover === "function") {
      dock.setAttribute("popover", "manual");
      dock.showPopover();
    }
    // What is said is over both of them.
    releaseToasts();
    releaseToasts = holdToasts(dialog);
  };
  raise();
  // A runtime may show the dialog only after this, and so over the dock.
  const frame = view?.requestAnimationFrame(() => {
    const { left, top, width, height } = dock.getBoundingClientRect();
    if (dialog.contains(page.elementFromPoint(left + width / 2, top + height / 2))) raise();
  });
  const measure = () =>
    dialog.style.setProperty("--wui-dialog-dock", `${Math.round(dock.offsetHeight)}px`);
  measure();
  const sizes =
    typeof view?.ResizeObserver === "function" ? new view.ResizeObserver(measure) : undefined;
  sizes?.observe(dock);
  // To the dialog the dock is something that opened inside it: a press there is not outside.
  const own = () => openOverlays(page).find((entry) => entry.content() === dialog);
  const overlay = enterOverlay(page, { content: () => dock, parent: () => own() ?? null });
  const stopKeys = listen(dock, "keydown", (event) => {
    const { key, defaultPrevented, target } = event as KeyboardEvent;
    if (key !== "Escape" || defaultPrevented || !view || !overlay.isTopmost()) return;
    // A dialog written in the dock hears its own.
    if (dialog.contains(target as Node)) return;
    const asked = new view.KeyboardEvent("keydown", event as KeyboardEvent);
    dialog.dispatchEvent(asked);
    if (asked.defaultPrevented) event.preventDefault();
  });
  return () => {
    if (frame !== undefined) view?.cancelAnimationFrame(frame);
    sizes?.disconnect();
    stopKeys();
    overlay.leave();
    releaseToasts();
    const giveBack = () => {
      if (lent.get(dock) !== giveBack) return;
      lent.delete(dock);
      dock.removeAttribute("popover");
      dock.removeAttribute("data-lent");
      if (isDark) dock.classList.remove("dark");
      dialog.style.removeProperty("--wui-dialog-dock");
    };
    lent.set(dock, giveBack);
    // A dialog on its way out is still over the place the dock goes back to.
    const leaving = dialog.isConnected ? (dialog.getAnimations?.() ?? []) : [];
    if (leaving.length === 0) giveBack();
    else void Promise.allSettled(leaving.map(({ finished }) => finished)).then(giveBack);
  };
}

/**
 * Keeps the dock of the shell around `dialog`, or else the one on its page, in reach over it while
 * it is open: focus goes between the two of them, and everything else is out of reach. Returns what
 * ends it.
 */
export function keepShellDock(dialog: HTMLElement | null | undefined): () => void {
  if (!dialog) return () => {};
  const page = dialog.ownerDocument;
  const dock = dockIn(dialog.closest(partSelector("app-shell", "root"))) ?? dockIn(page);
  if (dock) lent.get(dock)?.();
  const giveBack = dock && lend(dock, dialog);
  const release = keepReach(page.body, dock ? [dialog, dock] : [dialog]);
  return () => {
    release();
    giveBack?.();
    // The runtime may have tried to give focus back to something that was still out of reach.
    if (!dialog.isConnected || dialog.getAttribute("data-state") === "closed")
      returnFocus(dialog, originOf(dialog));
  };
}
