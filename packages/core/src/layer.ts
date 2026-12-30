/*
 * Overlays on the platform. Where the browser has them, an overlay goes in the top layer — a modal
 * one through `<dialog>.showModal()`, every other one through the Popover API — and is placed
 * against its trigger by CSS anchor positioning. Where it does not, the overlay stays where the
 * runtime rendered it (a portal, a fixed position, a z-index from the stylesheet) and is placed by
 * measuring. Either way Core alone decides when it opens and closes: a popover is `manual`, and a
 * close request of the browser's own (Android's back) is refused and put to the owner, so Escape,
 * a press outside and the owner's veto go through the controllers as they always have.
 *
 * A runtime calls these with elements already on the page, from an effect: nothing here runs at
 * import, and nothing reads the page outside these calls.
 */

import { readKeyboardInset, watchKeyboardInset } from "./environment";
import { listen } from "./listen";
import { relayMotionScope } from "./motion-scope";
import {
  type FloatingAlign,
  type FloatingPlacement,
  type FloatingSide,
  physicalSide,
  placeFloating,
  type RectLike,
} from "./positioning";
import { holdToasts, inToasts, toastHost } from "./toast-host";

/** What this page's browser can do for an overlay. */
export interface LayerSupport {
  /** `<dialog>.showModal()`: a modal in the top layer, the page behind it inert. */
  readonly modal: boolean;
  /** The Popover API: a non-modal overlay in the top layer. */
  readonly popover: boolean;
  /** CSS anchor positioning, with `position-area` and `position-try-fallbacks`. */
  readonly anchor: boolean;
}

/**
 * The attribute that keeps every overlay inside it on the fallback path — no top layer, no anchor
 * positioning — whatever the browser has: `<html data-wui-overlay="fallback">`. For a test of the
 * fallback in a browser that has the platform features, and for a page that must (a host whose
 * own overlays are z-indexed above everything, say). Read as each overlay opens; put it on the
 * root element, as React and Vue's teleported overlays are rendered outside the component.
 */
export const OVERLAY_FALLBACK_ATTRIBUTE = "data-wui-overlay";

/**
 * The attribute that leaves Android's back button and gesture to the page, for an overlay it is on
 * and every one inside it: `<html data-wui-back="off">`. Without it, where the browser can tell,
 * back closes the overlay on top and goes nowhere. For a page whose own navigation closes them, or
 * steps back inside one: with an entry in the history for each, or in an app around the page that
 * handles the button. Read as an overlay opens, from the nearest element that has it: `"on"` gives
 * back to what is inside.
 */
export const OVERLAY_BACK_ATTRIBUTE = "data-wui-back";

const NONE: LayerSupport = { modal: false, popover: false, anchor: false };

/** The element `node` is, or a document's root element. */
function elementOf(node: unknown): Element | undefined {
  if (typeof node !== "object" || node === null) return undefined;
  const root = (node as Partial<Document>).documentElement;
  if (root !== undefined && root !== null) return root;
  return typeof (node as Partial<Element>).closest === "function" ? (node as Element) : undefined;
}

/**
 * What the browser `node` is in can do for an overlay — `node` an element or a document — unless
 * the page keeps overlays on the fallback path (`OVERLAY_FALLBACK_ATTRIBUTE`). Without a browser
 * (a test DOM such as jsdom, which has none of these), nothing.
 */
export function layerSupport(node: unknown): LayerSupport {
  const element = elementOf(node);
  if (element === undefined) return NONE;
  if (element.closest(`[${OVERLAY_FALLBACK_ATTRIBUTE}="fallback"]`) !== null) return NONE;
  // Each looked up as it is, absent from an environment that lacks it.
  const view = element.ownerDocument?.defaultView as
    | {
        CSS?: { supports?: (property: string, value: string) => boolean };
        HTMLDialogElement?: { prototype: Partial<HTMLDialogElement> };
        HTMLElement?: { prototype: Partial<HTMLElement> };
      }
    | null
    | undefined;
  if (view === null || view === undefined) return NONE;
  const supports = (property: string, value: string) =>
    typeof view.CSS?.supports === "function" && view.CSS.supports(property, value);
  return {
    modal: typeof view.HTMLDialogElement?.prototype.showModal === "function",
    popover: typeof view.HTMLElement?.prototype.showPopover === "function",
    anchor:
      supports("anchor-name", "--wui") &&
      supports("position-area", "block-end") &&
      supports("position-try-fallbacks", "flip-block"),
  };
}

/**
 * Where a runtime renders `viewport`, the box a page's toasts show in, once it is on the page: into
 * the element that goes into the modal on top (`toastHost`). `undefined` is where it is written, as
 * no modal of WeiUI's makes the page behind it inert there.
 */
export function toastPlace(viewport: Element): HTMLElement | undefined {
  return layerSupport(viewport).modal ? toastHost(viewport.ownerDocument) : undefined;
}

/** How an overlay is shown and placed. */
export interface LayerOptions {
  /**
   * A modal: `showModal()`, for content that is a `<dialog>`. Anything else — and a modal that is
   * not a `<dialog>` — is a `manual` popover. @default false
   */
  modal?: boolean;
  /**
   * The element the content is placed against (its trigger), or that element's ID. Without one,
   * the stylesheet places the content: a dialog in the middle of the viewport, a drawer at its edge.
   */
  anchor?: Element | string | null;
  /** The side of the anchor it opens on; `start` / `end` follow the writing direction. @default "bottom" */
  side?: FloatingSide;
  /** Where it lines up along that side. @default "start" */
  align?: FloatingAlign;
  /** The gap between the anchor and the content, in pixels. @default 8 */
  offset?: number;
  /** How close to the viewport's edges a measured placement may come, in pixels. @default 8 */
  padding?: number;
  /** At least as wide as the anchor: a select's or a combobox's list. @default false */
  matchWidth?: boolean;
  /**
   * Whether to place the content by measuring where the browser cannot anchor it. Off for a
   * runtime with a measured placement of its own (React's). @default true
   */
  measure?: boolean;
  /**
   * Called when the browser asks for the overlay to close (Android's back, unless the page keeps
   * that: `OVERLAY_BACK_ATTRIBUTE`), or has closed a modal on its own: it does so for a page that
   * refuses one request after another without user activation in between. The owner hears of it as
   * of an Escape, and closes the layer or leaves it open: a modal the browser closed is then shown
   * again. Without this, back is the page's.
   */
  onDismiss?: () => void;
  /**
   * A backdrop the runtime renders beside the content (a modal's overlay, on the fallback path).
   * Out of the top layer it is stacked with the content: above every overlay open before them,
   * just below the content.
   */
  backdrop?: HTMLElement | null;
  /**
   * The content of the overlay this one opened inside, where the page does not show it inside it
   * (it is rendered through a portal): on the fallback path it is stacked above that one even when
   * that one is shown after it, as a runtime may show an inner overlay first. A function is asked
   * as the stacking is worked out: the outer content may not be at hand yet as the inner opens.
   */
  within?: Element | null | (() => Element | null | undefined);
}

/** An overlay that `openLayer` showed. */
export interface Layer {
  /** `native`: it is in the top layer. `fallback`: it stays where the runtime rendered it. */
  readonly path: "native" | "fallback";
  /** How it is placed: by the browser against the anchor, by measuring, or by the stylesheet. */
  readonly placement: "anchor" | "measured" | "none";
  /**
   * Looks again: a measured placement places the content anew (it changed size, say); an anchored
   * one reads which side the browser has it on.
   */
  update(): void;
  /** Takes it out of the top layer and stops measuring. Safe to call more than once. */
  close(): void;
}

/** The point on an anchor its overlay opens at, from the top left of its box (`anchorAt`). */
const anchorPoints = new WeakMap<Element, { readonly x: number; readonly y: number }>();
/** The gap between that point and the overlay, in pixels: the pointer does not cover it. */
const POINT_OFFSET = 2;

/**
 * From now on an overlay placed against `anchor` opens at a point of it, below and towards the end
 * of the line, whatever its side: at `at`, in client coordinates (a pointer), or under the start of
 * the element `at` (what has focus). The point stays where it is on the anchor as the page scrolls.
 */
export function anchorAt(
  anchor: unknown,
  at: { readonly x: number; readonly y: number } | Element,
): void {
  const element = elementOf(anchor);
  if (element === undefined) return;
  let { x, y } = at as { x: number; y: number };
  if ("getBoundingClientRect" in at) {
    const box = at.getBoundingClientRect();
    x = readRtl(at) ? box.right : box.left;
    y = box.bottom;
  }
  const { left, top } = element.getBoundingClientRect();
  anchorPoints.set(element, { x: x - left, y: y - top });
}

/** The anchor name each anchor element was given, so that every overlay on it shares one. */
const anchorNames = new WeakMap<Element, string>();
let anchorCount = 0;

function anchorNameOf(anchor: HTMLElement): string {
  let name = anchorNames.get(anchor);
  if (name === undefined) {
    anchorCount += 1;
    name = `--wui-anchor-${anchorCount}`;
    anchorNames.set(anchor, name);
  }
  if (anchor.style.getPropertyValue("anchor-name") !== name)
    anchor.style.setProperty("anchor-name", name);
  return name;
}

/**
 * `position-area` for a side and an alignment: the same placement the measured path computes.
 *
 * Centered, it spans the whole of the other axis (`span-all`), where the browser centers it on the
 * anchor and keeps it inside the viewport. The one track of `center` is only as wide as the
 * anchor: content wider than its anchor (most tooltips) overflows it on every side it could flip
 * to, so the browser finds no fallback that fits and never flips.
 */
export function positionArea(side: FloatingSide, align: FloatingAlign): string {
  if (side === "top" || side === "bottom") {
    const inline =
      align === "center" ? "span-all" : align === "start" ? "span-inline-end" : "span-inline-start";
    return `${side === "top" ? "block-start" : "block-end"} ${inline}`;
  }
  if (side === "start" || side === "end") {
    const block =
      align === "center" ? "span-all" : align === "start" ? "span-block-end" : "span-block-start";
    return `${side === "start" ? "inline-start" : "inline-end"} ${block}`;
  }
  const block = align === "center" ? "span-all" : align === "start" ? "span-bottom" : "span-top";
  return `${side} ${block}`;
}

/** The side across from each, logical ones too. */
const FAR_SIDE: Record<FloatingSide, FloatingSide> = {
  top: "bottom",
  bottom: "top",
  start: "end",
  end: "start",
  left: "right",
  right: "left",
};

/** The margin that holds the gap, on the content's side that faces the anchor. */
function gapMargin(side: FloatingSide): string {
  switch (side) {
    case "top":
      return "margin-block-end";
    case "bottom":
      return "margin-block-start";
    case "start":
      return "margin-inline-end";
    case "end":
      return "margin-inline-start";
    case "left":
      return "margin-right";
    default:
      return "margin-left";
  }
}

const isDialog = (element: Element): element is HTMLDialogElement => element.localName === "dialog";

/** Whether `element` shows as an open popover (a page without the API has none). */
function popoverOpen(element: HTMLElement): boolean {
  try {
    return element.matches(":popover-open");
  } catch {
    return false;
  }
}

/**
 * Shows `content` — already rendered, and visible as far as the runtime's own attributes go — as
 * an overlay: in the top layer and anchored where the browser can, as before where it cannot.
 * Returns the `Layer`, whose `close()` takes it out again; a runtime that unmounts the content
 * calls it all the same, before or after.
 *
 * In the top layer a `<dialog>` is shown with `showModal()`, and the page's toasts with it. Any
 * other overlay gets `popover="manual"`: never dismissed by the browser itself, and stacked by the
 * order of opening. Core's Escape handling, and the owner's veto, decide when either closes; a
 * close request of the browser's own goes to `onDismiss`. On the fallback path a `<dialog>` gets
 * the `open` attribute, and nothing else changes.
 *
 * `data-wui-layer` on the content says which path it took (`modal`, `popover`, `fallback`), and
 * `data-wui-position` how it is placed (`anchor`, `measured`), for a stylesheet.
 */
export function openLayer(content: HTMLElement, options: LayerOptions = {}): Layer {
  return open(content, options, placeAgainstAnchor);
}

/** What `openUnanchoredLayer` takes: `openLayer`'s options but those of a placement. */
export type UnanchoredLayerOptions = Pick<
  LayerOptions,
  "modal" | "onDismiss" | "backdrop" | "within"
>;

/**
 * `openLayer` for an overlay that is placed against nothing — a dialog, a drawer, a command
 * palette: the stylesheet places it. It brings none of the placement with it (anchoring,
 * measuring, the arrow), which `openLayer` holds for any overlay it may be given.
 */
export function openUnanchoredLayer(
  content: HTMLElement,
  options: UnanchoredLayerOptions = {},
): Layer {
  return open(content, options, undefined);
}

/** How an open layer is placed: what `placeAgainstAnchor` is, and the unanchored path leaves out. */
type Placer = (
  content: HTMLElement,
  options: LayerOptions,
  support: LayerSupport,
  isClosed: () => boolean,
  cleanups: (() => void)[],
) => Pick<Layer, "placement" | "update">;

/** Content `close()` made inert for its exit: open again, it is made usable again. */
const exiting = new WeakSet<Element>();
/** A layer kept for its CSS exit keeps the trigger's scope until that exit settles. */
const motionScopes = new WeakMap<Element, () => void>();

/** Whether the browser's close requests go to the owner of `content`. */
const answersBack = (content: Element, { onDismiss }: LayerOptions) =>
  onDismiss !== undefined &&
  content.closest(`[${OVERLAY_BACK_ATTRIBUTE}]`)?.getAttribute(OVERLAY_BACK_ATTRIBUTE) !== "off";

/** The documents where a close request was answered just now, or an Escape heard. */
const answered = new WeakSet<Document>();

/** Two tasks long: a browser may make its request in a task of its own, queued after the key's. */
function answer(document: Document): void {
  answered.add(document);
  setTimeout(() => setTimeout(() => answered.delete(document), 0), 0);
}

/**
 * Puts a close request of the browser's to an overlay's owner. One request reaches every overlay
 * that opened without user activation in between, the last one first: only that one hears of it.
 */
function ask(document: Document, { onDismiss }: LayerOptions): void {
  if (answered.has(document)) return;
  answer(document);
  onDismiss?.();
}

/**
 * An Escape pressed in `content` is its controller's, which may leave the key's default alone: what
 * the browser then asks, of this overlay or one below, goes to no owner. One pressed in a toast the
 * modal holds does: the modal's controller may not hear that key (React's does not).
 */
function hearEscape(content: HTMLElement): () => void {
  return listen(
    content,
    "keydown",
    (event) => {
      if ((event as KeyboardEvent).key === "Escape" && !inToasts(content, event.target))
        answer(content.ownerDocument);
    },
    true,
  );
}

/** The contents of the layers open on each document that something may close, the last one last. */
const dismissible = new WeakMap<Document, HTMLElement[]>();

/**
 * Has an Escape reach `content`, the layer on top, though focus is on nothing: what had it is gone
 * from the page, say. The browser may ask for a close then, but not everywhere, nor where the page
 * keeps that to itself; and a key pressed on the page is heard by no controller. The key is asked
 * of the content as if it had been pressed there, so that its owner may refuse it as ever.
 */
function hearLostEscape(content: HTMLElement): () => void {
  const document = content.ownerDocument;
  const layers = dismissible.get(document) ?? [];
  dismissible.set(document, layers);
  layers.push(content);
  const stop = listen(document, "keydown", (event) => {
    const { key, target, defaultPrevented } = event as KeyboardEvent;
    const view = document.defaultView;
    if (key !== "Escape" || defaultPrevented || view === null) return;
    if (target !== document.body && target !== document.documentElement) return;
    if (layers[layers.length - 1] !== content) return;
    const asked = new view.KeyboardEvent("keydown", event as KeyboardEvent);
    content.dispatchEvent(asked);
    if (asked.defaultPrevented) event.preventDefault();
  });
  return () => {
    stop();
    layers.splice(layers.indexOf(content), 1);
  };
}

/** Shows a modal `<dialog>` in the top layer. Returns what hides it. */
function showModal(
  content: HTMLDialogElement,
  options: LayerOptions,
  isClosed: () => boolean,
  cleanups: (() => void)[],
): () => void {
  const document = content.ownerDocument;
  const back = answersBack(content, options);
  // The browser closes it for a close request of its own at most (where it understands this)...
  content.setAttribute("closedby", back ? "closerequest" : "none");
  /** A request the browser closes the dialog for, refused or not: its owner is not asked again. */
  let told: { readonly focused: Element | null } | undefined;
  // ...and that is refused: Core heard an Escape already, and the owner hears of any other.
  const requested = (event: Event) => {
    // (A file input in it, closed without a choice, says so with a `cancel` that bubbles.)
    if (event.target && event.target !== content) return;
    event.preventDefault();
    if (!back) return;
    told = event.cancelable === false ? { focused: document.activeElement } : undefined;
    ask(document, options);
  };
  let releaseToasts = () => {};
  const show = () => {
    if (!content.open) content.showModal();
    releaseToasts();
    releaseToasts = holdToasts(content);
  };
  const dismissed = () => {
    if (isClosed()) return;
    const request = told;
    told = undefined;
    if (request === undefined) options.onDismiss?.();
    // The owner may have left it open: shown again, with focus where it was.
    document.defaultView?.requestAnimationFrame?.(() => {
      if (isClosed() || content.open || !content.isConnected) return;
      show();
      const focused = request?.focused as HTMLElement | null | undefined;
      if (focused && content.contains(focused)) focused.focus({ preventScroll: true });
    });
  };
  cleanups.push(listen(content, "cancel", requested), listen(content, "close", dismissed));
  cleanups.push(() => releaseToasts());
  show();
  return () => {
    if (content.open) content.close();
  };
}

/** The browser's `CloseWatcher`, as far as it is used here: TypeScript has no type for it. */
type CloseWatcher = EventTarget & { destroy(): void };

/**
 * Hears the browser's close requests for an overlay that is not a modal `<dialog>`, where the
 * browser has `CloseWatcher`. Returns what stops it.
 */
function watchCloseRequests(
  document: Document,
  options: LayerOptions,
  isClosed: () => boolean,
): () => void {
  const view = document.defaultView as (Window & { CloseWatcher?: new () => CloseWatcher }) | null;
  const Watcher = view?.CloseWatcher;
  if (Watcher === undefined) return () => {};
  let watcher: CloseWatcher;
  const start = () => {
    watcher = new Watcher();
    watcher.addEventListener("close", () => {
      ask(document, options);
      // It hears one request: an overlay the owner left open needs another.
      view?.requestAnimationFrame(() => {
        if (!isClosed()) start();
      });
    });
  };
  start();
  return () => watcher.destroy();
}

function open(content: HTMLElement, options: LayerOptions, place: Placer | undefined): Layer {
  const support = layerSupport(content);
  const document = content.ownerDocument;
  const view = document.defaultView;
  const cleanups = [hearEscape(content)];
  if (options.onDismiss !== undefined) cleanups.push(hearLostEscape(content));
  let closed = false;
  if (exiting.has(content)) {
    exiting.delete(content);
    content.removeAttribute("inert");
  }

  motionScopes.get(content)?.();
  const source =
    typeof options.anchor === "string"
      ? document.getElementById(options.anchor)
      : (options.anchor ?? controlOf(content));
  const scoped =
    source && !content.contains(source)
      ? relayMotionScope(source, content, options.backdrop)
      : undefined;
  const releaseMotion = () => {
    if (motionScopes.get(content) !== releaseMotion) return;
    motionScopes.delete(content);
    scoped?.stop();
    scoped?.restore();
  };
  if (scoped) motionScopes.set(content, releaseMotion);

  // The top layer.
  let path: Layer["path"] = "fallback";
  let hide = () => {};
  if (options.modal && isDialog(content) && support.modal) {
    path = "native";
    content.setAttribute("data-wui-layer", "modal");
    hide = showModal(content, options, () => closed, cleanups);
  } else if (support.popover) {
    path = "native";
    content.setAttribute("data-wui-layer", "popover");
    if (content.getAttribute("popover") !== "manual") content.setAttribute("popover", "manual");
    // A non-modal `<dialog>` is shown, too: the stylesheet hides one without `open`.
    const opened = isDialog(content) && !content.hasAttribute("open");
    if (opened) content.setAttribute("open", "");
    if (!popoverOpen(content)) content.showPopover();
    if (answersBack(content, options))
      cleanups.push(watchCloseRequests(document, options, () => closed));
    hide = () => {
      if (popoverOpen(content)) content.hidePopover();
      if (opened) content.removeAttribute("open");
    };
  } else {
    content.setAttribute("data-wui-layer", "fallback");
    if (isDialog(content) && !content.hasAttribute("open")) {
      content.setAttribute("open", "");
      hide = () => content.removeAttribute("open");
    }
    // Out of the top layer, what opens later is stacked above what is open already, as the top
    // layer would stack it: a dialog opened from a drawer above the drawer, a picker above both.
    const backdrop = options.backdrop ?? null;
    const elements = backdrop === null ? [content] : [backdrop, content];
    const within = options.within;
    cleanups.push(
      stackAbove(document, elements, typeof within === "function" ? within : () => within),
    );
  }

  // An on-screen keyboard: the part of the layout viewport the visual viewport has lost at its
  // bottom, for a modal's stylesheet to keep the content (and its focused field) above.
  if (options.modal && view !== null) {
    const keyboard = () => {
      const inset = readKeyboardInset(view);
      if (inset > 0) content.style.setProperty("--wui-keyboard-inset", `${inset}px`);
      else content.style.removeProperty("--wui-keyboard-inset");
    };
    cleanups.push(watchKeyboardInset(keyboard, view));
    keyboard();
  }

  // The placement: against the anchor, where the caller places it so; else the stylesheet's.
  const placed = place?.(content, options, support, () => closed, cleanups);
  const placement = placed?.placement ?? "none";
  const update = placed?.update ?? (() => {});
  if (placement === "none") content.removeAttribute("data-wui-position");

  return {
    path,
    placement,
    update,
    close() {
      if (closed) return;
      closed = true;
      for (const cleanup of cleanups.splice(0)) cleanup();
      hide();
      if (scoped) {
        const effects = content.isConnected
          ? [content, options.backdrop]
              .flatMap((element) => element?.getAnimations?.() ?? [])
              .filter(
                (effect) =>
                  effect.playState === "running" &&
                  Number.isFinite(effect.effect?.getComputedTiming().endTime),
              )
          : [];
        if (effects.length)
          void Promise.allSettled(effects.map((effect) => effect.finished)).then(releaseMotion);
        else releaseMotion();
      }
      // Closed for everyone at once, while it may still be seen going: its exit (a fade, a slide,
      // `display` and `overlay` held by `allow-discrete`) is drawn, but nothing in it takes focus or
      // a press, and it is out of the accessibility tree (`inert`), for as long as the exit runs —
      // which WebKit, busy, has stretched to seconds. Inert drawing is the same drawing. Focus in
      // it is lost with it, and given back as Core's `returnFocus` says; its trigger is not in it.
      if (content.isConnected && !content.hasAttribute("inert")) {
        content.setAttribute("inert", "");
        exiting.add(content);
      }
    },
  };
}

/**
 * Places `content` against `options.anchor`: by the browser's anchor positioning where it has it,
 * by measuring otherwise (unless `measure` is off), with its arrow. No anchor: the stylesheet's.
 */
const placeAgainstAnchor: Placer = (content, options, support, isClosed, cleanups) => {
  const document = content.ownerDocument;
  const view = document.defaultView;
  const anchor =
    typeof options.anchor === "string"
      ? document.getElementById(options.anchor)
      : (options.anchor ?? null);
  const point = anchor === null ? undefined : anchorPoints.get(anchor);
  const side = point ? "bottom" : (options.side ?? "bottom");
  const align = point ? "start" : (options.align ?? "start");
  const offset = point ? POINT_OFFSET : (options.offset ?? 8);
  const style = content.style;
  let placement: Layer["placement"] = "none";
  let update = () => {};
  if (anchor !== null && support.anchor && "style" in anchor && point === undefined) {
    placement = "anchor";
    const name = anchorNameOf(anchor as HTMLElement);
    style.setProperty("position", "fixed");
    style.setProperty("position-anchor", name);
    style.setProperty("inset", "auto");
    style.setProperty("margin", "0");
    style.setProperty(gapMargin(side), `${offset}px`);
    // Away from the anchor it stays inside the window's padding, as measured. Along its side a
    // margin would move it off the anchor's edge.
    style.setProperty(gapMargin(FAR_SIDE[side]), `${options.padding ?? 8}px`);
    style.setProperty("position-area", positionArea(side, align));
    // Flipped to the other side when there is no room, and to the other alignment.
    const [first, second] =
      side === "top" || side === "bottom"
        ? ["flip-block", "flip-inline"]
        : ["flip-inline", "flip-block"];
    style.setProperty("position-try-fallbacks", `${first}, ${second}, ${first} ${second}`);
    // As wide as the anchor at least, but never wider than the viewport inside its padding.
    if (options.matchWidth)
      style.setProperty(
        "min-inline-size",
        `min(anchor-size(inline), 100vw - ${2 * (options.padding ?? 8)}px)`,
      );
  } else if (anchor !== null && options.measure !== false && view !== null) {
    placement = "measured";
    style.setProperty("position", "fixed");
    style.setProperty("inset", "auto");
    style.setProperty("margin", "0");
    // Content that stays on the page may have been anchored by the browser the last time.
    for (const name of ["position-anchor", "position-area", "position-try-fallbacks"])
      style.removeProperty(name);
    update = () => {
      // What it was pressed on may go while it is open: it stays where it is then.
      if (isClosed() || (point !== undefined && !anchor.isConnected)) return;
      const box: RectLike = (() => {
        const rect = anchor.getBoundingClientRect();
        if (point !== undefined)
          return { x: rect.left + point.x, y: rect.top + point.y, width: 0, height: 0 };
        return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
      })();
      if (options.matchWidth) style.setProperty("min-inline-size", `${box.width}px`);
      const rtl = view.getComputedStyle(anchor).direction === "rtl";
      const root = document.documentElement;
      const where = placeFloating(
        box,
        { width: content.offsetWidth, height: content.offsetHeight },
        {
          side,
          align,
          offset,
          padding: options.padding,
          rtl,
          viewport: {
            width: root.clientWidth || view.innerWidth,
            height: root.clientHeight || view.innerHeight,
          },
        },
      );
      style.setProperty("left", `${where.x}px`);
      style.setProperty("top", `${where.y}px`);
      content.setAttribute("data-side", where.side);
      // An arrow in it points at the anchor's middle, kept on the content's edge.
      const arrow = arrowOf(content);
      if (arrow !== null) {
        const size = arrowSize(arrow);
        const vertical = where.side === "top" || where.side === "bottom";
        const along = vertical
          ? box.x + box.width / 2 - where.x - size / 2
          : box.y + box.height / 2 - where.y - size / 2;
        const room = (vertical ? content.offsetWidth : content.offsetHeight) - size;
        placeArrow(arrow, where.side, `${Math.max(0, Math.min(along, Math.max(room, 0)))}px`);
      }
    };
    watch(view, anchor, content, update, cleanups);
    update();
  }
  if (placement !== "none") content.setAttribute("data-wui-position", placement);
  else content.removeAttribute("data-wui-position");
  if (placement === "anchor" && anchor !== null) {
    const asked = physicalSide(side, readRtl(anchor));
    const arrow = arrowOf(content);
    let shown: FloatingPlacement["side"] | undefined;
    // The browser flips the content to the other side where the one asked for has no room
    // (`position-try-fallbacks`), and back as the page scrolls: `data-side` and the arrow say
    // where it is, read from where the browser put it.
    const follow = () => {
      if (isClosed()) return;
      const now = sideShown(anchor, content, asked);
      if (now === shown) return;
      shown = now;
      content.setAttribute("data-side", now);
      // An arrow points at the anchor's middle, from the edge that faces it.
      if (arrow !== null) placeArrow(arrow, now);
    };
    follow();
    if (view !== null) watch(view, anchor, content, follow, cleanups);
    update = follow;
  }

  return { placement, update };
};

/**
 * Runs `look` whenever where `content` sits against `anchor` may have changed: the window was
 * resized, something scrolled, either of them changed size. What undoes it goes on `cleanups`.
 */
function watch(
  view: Window & typeof globalThis,
  anchor: Element,
  content: HTMLElement,
  look: () => void,
  cleanups: (() => void)[],
): void {
  const document = content.ownerDocument;
  cleanups.push(
    listen(view, "resize", look),
    listen(document, "scroll", look, { capture: true, passive: true }),
  );
  if (typeof view.ResizeObserver === "function") {
    const observer = new view.ResizeObserver(() => look());
    observer.observe(anchor);
    observer.observe(content);
    cleanups.push(() => observer.disconnect());
  }
}

/**
 * The side of `anchor` that `content` is on now, as the browser placed it: `asked`, or the one
 * opposite when the browser flipped it there. Where nothing is laid out (no boxes), `asked`.
 */
function sideShown(
  anchor: Element,
  content: HTMLElement,
  asked: FloatingPlacement["side"],
): FloatingPlacement["side"] {
  const against = anchor.getBoundingClientRect?.();
  const box = content.getBoundingClientRect?.();
  if (against === undefined || box === undefined || box.width + box.height === 0) return asked;
  if (asked === "top" || asked === "bottom")
    return box.top + box.height / 2 < against.top + against.height / 2 ? "top" : "bottom";
  return box.left + box.width / 2 < against.left + against.width / 2 ? "left" : "right";
}

/** The arrow of an overlay: its `arrow` part, inside the content (`data-part="arrow"`). */
function arrowOf(content: HTMLElement): HTMLElement | null {
  const arrow = content.querySelector?.('[data-part="arrow"]');
  return arrow != null && "style" in arrow ? (arrow as HTMLElement) : null;
}

/** An arrow's size in pixels: its `data-arrow-size`, 8 without one. */
function arrowSize(arrow: HTMLElement): number {
  return Number(arrow.getAttribute("data-arrow-size")) || 8;
}

/**
 * Draws an arrow on the edge of its overlay that faces the anchor (`side`, where the overlay sits):
 * a square turned a quarter, half out of the edge, at `along` from the edge's start, or, without
 * one, at the anchor's middle as the browser's anchor positioning places it.
 */
function placeArrow(
  arrow: HTMLElement,
  side: "top" | "bottom" | "left" | "right",
  along?: string,
): void {
  const size = arrowSize(arrow);
  const edge = ({ top: "bottom", right: "left", bottom: "top", left: "right" } as const)[side];
  const vertical = side === "top" || side === "bottom";
  const style = arrow.style;
  style.setProperty("position", "absolute");
  style.setProperty("width", `${size}px`);
  style.setProperty("height", `${size}px`);
  style.setProperty("background", "inherit");
  style.setProperty("transform", "rotate(45deg)");
  for (const each of ["top", "right", "bottom", "left"]) style.removeProperty(each);
  style.setProperty(edge, `-${size / 2}px`);
  if (along === undefined) {
    style.setProperty("position-anchor", "inherit");
    style.setProperty(vertical ? "left" : "top", `calc(anchor(center) - ${size / 2}px)`);
  } else style.setProperty(vertical ? "left" : "top", along);
}

/** An overlay on the fallback path, as its document's stacking knows it. */
interface Stacked {
  /** Its backdrop, when it has one, then its content. */
  readonly elements: readonly HTMLElement[];
  /** The content of the overlay it opened inside, when it is not inside it on the page. */
  readonly within: () => Element | null | undefined;
  /** The elements given a z-index here, to take it back from. */
  readonly raised: Set<HTMLElement>;
}

/** The overlays on the fallback path open on each document, in the order they opened. */
const fallbackLayers = new WeakMap<Document, Stacked[]>();

/** The z-index `element` is stacked at, as the stylesheet resolved it; 0 for `auto`. */
function zIndexOf(element: HTMLElement): number {
  const view = element.ownerDocument.defaultView;
  const value = Number.parseInt(view?.getComputedStyle(element).zIndex ?? "", 10);
  return Number.isFinite(value) ? value : 0;
}

/** The content of a stacked overlay: its last element. */
const contentOf = (layer: Stacked) => layer.elements[layer.elements.length - 1];

/** The open layer whose content `node` is, else the innermost one whose content holds it. */
function layerHolding(node: Element, layers: readonly Stacked[]): Stacked | undefined {
  let found: Stacked | undefined;
  for (const other of layers) {
    const content: HTMLElement | undefined = contentOf(other);
    if (content === undefined) continue;
    if (content === node) return other;
    const best: HTMLElement | undefined = found === undefined ? undefined : contentOf(found);
    if (content.contains(node) && (best === undefined || best.contains(content))) found = other;
  }
  return found;
}

/** Whether `layer` opened inside `ancestor`, directly or through others. */
function stackedWithin(layer: Stacked, ancestor: Stacked, layers: readonly Stacked[]): boolean {
  const seen = new Set<Stacked>();
  for (let at: Stacked | undefined = layer; at !== undefined && !seen.has(at); ) {
    seen.add(at);
    const within: Element | null = at.within() ?? null;
    if (within === null) return false;
    const owner: Stacked | undefined = layerHolding(within, layers);
    if (owner === ancestor) return true;
    at = owner;
  }
  return false;
}

/** Gives `layer`'s elements, in order, a z-index above every other open layer not inside it. */
function place(layer: Stacked, layers: readonly Stacked[]): void {
  for (const element of layer.raised) element.style.removeProperty("z-index");
  layer.raised.clear();
  let floor = Number.NEGATIVE_INFINITY;
  for (const other of layers)
    if (other !== layer && !stackedWithin(other, layer, layers))
      for (const element of other.elements)
        if (element.isConnected !== false) floor = Math.max(floor, zIndexOf(element));
  for (const element of layer.elements) {
    const own = zIndexOf(element);
    if (own > floor) floor = own;
    else {
      floor += 1;
      element.style.setProperty("z-index", String(floor));
      layer.raised.add(element);
    }
  }
}

/**
 * Stacks `elements` (a backdrop, then the content) above every fallback overlay open on
 * `document` — each keeps its own z-index when that is above already, and is raised just enough
 * when it is not — and then the ones open already that opened inside it (`within`) above it again:
 * a runtime may show an inner overlay before the outer one. Returns what takes them off the
 * stack, z-index and all.
 */
function stackAbove(
  document: Document,
  elements: readonly HTMLElement[],
  within: () => Element | null | undefined,
): () => void {
  let layers = fallbackLayers.get(document);
  if (layers === undefined) {
    layers = [];
    fallbackLayers.set(document, layers);
  }
  const open = layers;
  const layer: Stacked = { elements, within, raised: new Set() };
  open.push(layer);
  place(layer, open);
  for (const other of open)
    if (other !== layer && stackedWithin(other, layer, open)) place(other, open);
  return () => {
    const at = open.indexOf(layer);
    if (at >= 0) open.splice(at, 1);
    for (const element of layer.raised) element.style.removeProperty("z-index");
    layer.raised.clear();
  };
}

/** Whether `element` is laid out right to left. */
function readRtl(element: Element | null): boolean {
  const view = element?.ownerDocument.defaultView;
  return element !== null && view !== null && view !== undefined
    ? view.getComputedStyle(element).direction === "rtl"
    : false;
}

/** What a press is read for: where it landed, and on what. */
interface PressLike {
  target?: unknown;
  clientX?: unknown;
  clientY?: unknown;
}

/**
 * Whether a press (`pointerdown`, `mousedown`) landed outside every one of `regions` — the
 * overlay's content, and its own parts beside it that a press on is not outside either. A press on
 * a modal dialog's backdrop lands on the dialog element itself, outside its box: that is outside.
 */
export function pressedOutside(
  event: PressLike,
  regions: readonly (Element | null | undefined)[],
): boolean {
  const target = event.target as Node | null | undefined;
  if (target === null || target === undefined || typeof target !== "object") return false;
  for (const region of regions) {
    if (region === null || region === undefined || !region.contains(target)) continue;
    if (target !== region || typeof event.clientX !== "number" || typeof event.clientY !== "number")
      return false;
    const box = region.getBoundingClientRect();
    const within =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    // Content that covers the page around a sheet is itself that sheet's backdrop.
    const sheet = region.querySelector?.(':scope > [data-part="sheet"]');
    if (within && (sheet?.getClientRects().length ?? 0) > 0) continue;
    // A press on the element's own box is inside; one beside it, on its backdrop, is not.
    if (within || (box.width === 0 && box.height === 0)) return false;
  }
  return true;
}

/** The scroll locks on each document: how many modals hold it, and what undoes it. */
const scrollLocks = new WeakMap<Document, { count: number; restore: () => void }>();

/**
 * Keeps the page behind an open modal from scrolling, and keeps its layout where it was: the
 * scrollbar's room stays (`scrollbar-gutter: stable`) when there was a scrollbar to lose. Returns
 * what undoes it; nested modals share one lock, lifted as the last one closes.
 */
export function lockPageScroll(document: Document): () => void {
  const held = scrollLocks.get(document);
  if (held !== undefined) held.count += 1;
  else {
    const root = document.documentElement;
    const body = document.body;
    const view = document.defaultView;
    const scrollbar = view === null ? 0 : view.innerWidth - root.clientWidth;
    const overflow = body.style.overflow;
    const gutter = root.style.getPropertyValue("scrollbar-gutter");
    body.style.overflow = "hidden";
    if (scrollbar > 0) root.style.setProperty("scrollbar-gutter", "stable");
    scrollLocks.set(document, {
      count: 1,
      restore: () => {
        body.style.overflow = overflow;
        if (gutter === "") root.style.removeProperty("scrollbar-gutter");
        else root.style.setProperty("scrollbar-gutter", gutter);
      },
    });
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const lock = scrollLocks.get(document);
    if (lock === undefined) return;
    lock.count -= 1;
    if (lock.count > 0) return;
    scrollLocks.delete(document);
    lock.restore();
  };
}

/** What names a popup that is to be named as its control is. */
export interface ControlLabel {
  /** The IDs of the elements that label the control. */
  labelledBy?: string;
  /** The control's own `aria-label`, when nothing labels it by reference. */
  label?: string;
}

/**
 * What names `control` — its `aria-labelledby`, its `<label>`s, or its `aria-label` — and never
 * what it shows. For a listbox named as its combobox is: `aria-labelledby` pointing at the
 * combobox itself would read its value (an embedded control gives its value to a name it is
 * part of), not its label.
 */
export function labelOf(control: unknown): ControlLabel {
  if (typeof control !== "object" || control === null) return {};
  const element = control as Partial<HTMLButtonElement>;
  const labelledBy = element.getAttribute?.("aria-labelledby")?.trim();
  if (labelledBy) return { labelledBy };
  const labels = Array.from(element.labels ?? []);
  if (labels.length > 0 && labels.every((label) => label.id !== ""))
    return { labelledBy: labels.map((label) => label.id).join(" ") };
  if (labels.length > 0) {
    const text = labels.map((label) => (label.textContent ?? "").trim()).join(" ");
    if (text !== "") return { label: text };
  }
  const label = element.getAttribute?.("aria-label")?.trim();
  return label ? { label } : {};
}

/**
 * The control an open popup belongs to, and is placed against: the element that names the
 * popup's ID in `aria-controls` (a trigger, a combobox's field) or in `aria-describedby` (a
 * tooltip's trigger). For a runtime that holds no reference to it.
 */
export function controlOf(content: Element): Element | null {
  const id = content.id;
  if (!id) return null;
  const quoted = `"${id.replace(/["\\]/g, "\\$&")}"`;
  const document = content.ownerDocument;
  return (
    document.querySelector(`[aria-controls~=${quoted}]`) ??
    document.querySelector(`[aria-describedby~=${quoted}]`)
  );
}

/**
 * Calls `done` once `content`, which has just closed, is out of sight: when what its stylesheet
 * plays for that has ended, or at once where it plays nothing. For content that is taken off the
 * page as it closes. Returns what calls it off, for content that opens again meanwhile.
 */
export function afterExit(content: Element | null | undefined, done: () => void): () => void {
  let isOff = false;
  // A hidden page plays nothing, and would keep a film in it playing.
  const leaving = content?.ownerDocument.hidden ? [] : (content?.getAnimations?.() ?? []);
  if (leaving.length === 0) {
    done();
    return () => {};
  }
  void Promise.allSettled(leaving.map(({ finished }) => finished)).then(() => {
    if (!isOff) done();
  });
  return () => {
    isOff = true;
  };
}

/** How `showOverlay` shows an overlay: `openLayer`'s options, and two more. */
export interface OverlayOptions extends LayerOptions {
  /**
   * Placed against the control that names it (`aria-controls`, `aria-describedby`; see
   * `controlOf`), when no `anchor` is given.
   */
  anchored?: boolean;
  /** Keeps the page behind from scrolling while it is open (a modal's). */
  lockScroll?: boolean;
}

/**
 * Shows `content` through `openLayer` — in the top layer and anchored where the browser can,
 * measured where it cannot — placed against its control when `anchored`, with the page's scroll
 * locked when `lockScroll`. Returns what takes it out again, and the scroll lock off.
 */
export function showOverlay(content: HTMLElement, options: OverlayOptions = {}): () => void {
  // (An overlay that is placed against nothing: `showUnanchoredOverlay`, which brings less.)
  const { anchored, lockScroll, ...layer } = options;
  const anchor = layer.anchor ?? (anchored ? controlOf(content) : null);
  const opened = openLayer(content, { ...layer, anchor });
  const unlock = lockScroll ? lockPageScroll(content.ownerDocument) : undefined;
  return () => {
    unlock?.();
    opened.close();
  };
}

/** How `showUnanchoredOverlay` shows an overlay: `openUnanchoredLayer`'s options, and the scroll lock. */
export interface UnanchoredOverlayOptions extends UnanchoredLayerOptions {
  /** Keeps the page behind from scrolling while it is open (a modal's). */
  lockScroll?: boolean;
}

/**
 * `showOverlay` for an overlay that is placed against nothing (a dialog, a drawer): shown through
 * `openUnanchoredLayer`, with the page's scroll locked when `lockScroll`. Returns what takes it
 * out again, and the scroll lock off.
 */
export function showUnanchoredOverlay(
  content: HTMLElement,
  options: UnanchoredOverlayOptions = {},
): () => void {
  const { lockScroll, ...layer } = options;
  const opened = openUnanchoredLayer(content, layer);
  const unlock = lockScroll ? lockPageScroll(content.ownerDocument) : undefined;
  return () => {
    unlock?.();
    opened.close();
  };
}
