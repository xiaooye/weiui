/*
 * Words said through a live region. A screen reader reads a live region when what it holds
 * changes — not when it arrives on the page already holding words. So a status a component shows
 * (a list's "Loading…", a toast, a button that started work) is said only if its region was on
 * the page, empty, before the words were written into it: written in the same task as the region
 * is added, they arrive with it and are never read.
 *
 * The pattern every runtime follows, with the functions below:
 *
 * - A status part is a live region rendered without content of its own: the runtime renders the
 *   element and leaves its text to `createLiveText`, which writes it.
 * - A region added just now takes its words a frame later; one that has been on the page since
 *   an earlier frame takes them at once. The same words twice in a row are said again: the region
 *   is emptied, and they come back a frame later.
 * - Where there is no region of the component's own that is on the page before the words (a
 *   button that starts to load), they go to the page's own regions: `announceOnPage`, made ready
 *   beforehand with `preparePageAnnouncer`. An open modal takes them in with the page's toasts
 *   (`toastHost`), as nothing outside it is read; moved so, a region is new where it is, and its
 *   next words wait a frame again.
 *
 * Nothing here runs at import: each function is called with an element or document already on
 * the page, from a runtime's effect or event handler.
 */

import { toastHost } from "./toast-host";

/** How the words of a live region are said: politely, or at once. */
export type LivePriority = "polite" | "assertive";

/** What a live region's words are written into: its text. */
export interface LiveRegionElement {
  textContent: string | null;
  readonly ownerDocument?: Document | null;
}

/** Waits a frame, and returns what calls the wait off. */
export type FrameScheduler = (run: () => void) => () => void;

/** Waits for the next frame of the page `node` is on, or a moment where there is no frame to wait for. */
function nextFrame(node: LiveRegionElement): FrameScheduler {
  const view = node.ownerDocument?.defaultView ?? undefined;
  return (run) => {
    if (typeof view?.requestAnimationFrame === "function") {
      const frame = view.requestAnimationFrame(() => run());
      return () => view.cancelAnimationFrame(frame);
    }
    const timer = setTimeout(run, 16);
    return () => clearTimeout(timer);
  };
}

/** The modal `region` is in, if any. */
const modalAround = (region: LiveRegionElement) =>
  (region as Partial<Element>).closest?.("dialog") ?? null;

/** The words a live region says, written into it once it is ready to say them. */
export interface LiveText {
  /**
   * Says `text`: written now when the region has been on the page since an earlier frame, a frame
   * from now when it was added just now. `""` empties it (and calls off words not yet written).
   * The same words as the region holds empty it, and come back a frame later, to be said again.
   */
  say(text: string): void;
  /** Stops: words not yet written are not written. */
  dispose(): void;
}

export interface LiveTextOptions {
  /** How a frame is waited for. @default the page's `requestAnimationFrame` */
  schedule?: FrameScheduler;
  /**
   * The region has been on the page since an earlier frame, and takes its first words at once (a
   * region made earlier and kept). @default false
   */
  ready?: boolean;
}

/**
 * Takes over the words of `region`, a live region a runtime renders with no content of its own:
 * it is emptied now, and from then on `say()` writes what it says (see `LiveText`).
 */
export function createLiveText(region: LiveRegionElement, options: LiveTextOptions = {}): LiveText {
  const schedule = options.schedule ?? nextFrame(region);
  let ready = options.ready === true;
  let modal = modalAround(region);
  let pending: string | undefined;
  let cancel: (() => void) | undefined;
  let disposed = false;

  /** Empties the region now, and writes what is pending once a frame has passed. */
  const settle = () => {
    if ((region.textContent ?? "") !== "") region.textContent = "";
    ready = false;
    modal = modalAround(region);
    cancel?.();
    cancel = schedule(() => {
      cancel = undefined;
      ready = true;
      if (disposed || pending === undefined) return;
      region.textContent = pending;
      pending = undefined;
    });
  };

  if (!ready) settle();

  return {
    say(text) {
      if (disposed) return;
      pending = text === "" ? undefined : text;
      if (modalAround(region) !== modal) settle();
      if (!ready) return;
      // The same words as it holds would not change it: it is emptied, and they come back a frame
      // later, to be said again.
      if (text !== "" && (region.textContent ?? "").trim() === text.trim()) {
        settle();
        return;
      }
      pending = undefined;
      region.textContent = text;
    },
    dispose() {
      disposed = true;
      pending = undefined;
      cancel?.();
      cancel = undefined;
    },
  };
}

/** The IDs of the page's own live regions. */
const PAGE_REGION_IDS: Readonly<Record<LivePriority, string>> = {
  polite: "wui-live-region-polite",
  assertive: "wui-live-region-assertive",
};

/** The page's own regions, and their words, on each document. */
const pageRegions = new WeakMap<Document, Partial<Record<LivePriority, LiveText>>>();

/** Hides an element from sight, and from nothing else. */
function hideVisually(element: HTMLElement): void {
  element.className = "wui-sr-only";
  // Its own style, for a page without WeiUI's CSS. Written through the CSSOM, which a content
  // security policy without `unsafe-inline` allows.
  element.style.cssText =
    "position:absolute;inline-size:1px;block-size:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0";
}

function pageRegion(document: Document, priority: LivePriority): LiveText {
  let held = pageRegions.get(document);
  if (held === undefined) {
    held = {};
    pageRegions.set(document, held);
  }
  const known = held[priority];
  const id = PAGE_REGION_IDS[priority];
  const existing = document.getElementById(id);
  if (known !== undefined && existing !== null) return known;
  // A region already on the page (another copy of WeiUI made it) has been there since before.
  let region = existing;
  if (region === null) {
    // A page that was emptied took the host off with what it held: put back, it has the region still.
    const host = toastHost(document);
    region = host.querySelector?.<HTMLElement>(`#${id}`) ?? null;
    known?.dispose();
  }
  if (region === null) {
    region = document.createElement("div");
    region.id = id;
    region.setAttribute("role", priority === "assertive" ? "alert" : "status");
    region.setAttribute("aria-live", priority);
    region.setAttribute("aria-atomic", "true");
    hideVisually(region);
    toastHost(document).appendChild(region);
  }
  const text = createLiveText(region, { ready: existing !== null });
  held[priority] = text;
  return text;
}

/** How many components hold the page's own regions on each document: see `preparePageAnnouncer`. */
const pageHolders = new WeakMap<Document, number>();

/**
 * Puts the page's own live regions on `document` now, empty, so that words said through
 * `announceOnPage` later are read: for a component that may need to say something later and has
 * no region of its own (a button that may start to load). Call it as the component is mounted,
 * and what it returns as it is unmounted: once no component holds them, the regions leave the
 * page. Holding them again is safe.
 */
export function preparePageAnnouncer(document: Document): () => void {
  pageRegion(document, "polite");
  pageRegion(document, "assertive");
  pageHolders.set(document, (pageHolders.get(document) ?? 0) + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const left = (pageHolders.get(document) ?? 1) - 1;
    pageHolders.set(document, left);
    if (left > 0) return;
    const held = pageRegions.get(document);
    for (const priority of ["polite", "assertive"] as const) {
      held?.[priority]?.dispose();
      document.getElementById(PAGE_REGION_IDS[priority])?.remove();
    }
    pageRegions.delete(document);
  };
}

/**
 * Says `text` through the page's own live region of `priority`, made on first use: a region made
 * now says it a frame later, one already there at once (see `createLiveText`).
 */
export function announceOnPage(
  document: Document,
  text: string,
  priority: LivePriority = "polite",
): void {
  pageRegion(document, priority).say(text);
}

/**
 * Says `text` through `region`, a live region a runtime has just rendered with no content of its
 * own (a list's loading status): it takes the words a frame later (see `createLiveText`). Returns
 * what stops it, for the runtime to call as the region goes: words not yet written are not. For a
 * runtime's effect that holds while the status shows.
 */
export function sayInRegion(
  region: LiveRegionElement | null | undefined,
  text: string,
): () => void {
  if (region === null || region === undefined) return () => {};
  const live = createLiveText(region);
  live.say(text);
  return () => live.dispose();
}
