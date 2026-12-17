/*
 * Overlays on the platform. Where the browser has them, an overlay goes in the top layer — a modal
 * one through `<dialog>.showModal()`, every other one through the Popover API — and is placed
 * against its trigger by CSS anchor positioning. Where it does not, the overlay stays where the
 * runtime rendered it (a portal, a fixed position, a z-index from the stylesheet) and is placed by
 * measuring. Either way Core alone decides when it opens and closes: a popover is `manual`, a
 * modal's own close requests are refused, so Escape, a press outside and the owner's veto go
 * through the controllers as they always have.
 *
 * A runtime calls these with elements already on the page, from an effect: nothing here runs at
 * import, and nothing reads the page outside these calls.
 */
import {
  type FloatingAlign,
  type FloatingSide,
  physicalSide,
  placeFloating,
  type RectLike,
} from "./positioning";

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
   * Called when the browser closed a modal on its own, refusing to let the close request be
   * refused again (it does so for a page that refuses one twice without user activation in
   * between). The owner hears of it as of an Escape; the content is out of the top layer by then.
   */
  onDismiss?: () => void;
}

/** An overlay that `openLayer` showed. */
export interface Layer {
  /** `native`: it is in the top layer. `fallback`: it stays where the runtime rendered it. */
  readonly path: "native" | "fallback";
  /** How it is placed: by the browser against the anchor, by measuring, or by the stylesheet. */
  readonly placement: "anchor" | "measured" | "none";
  /** Measures again, for a measured placement: the content changed size, say. */
  update(): void;
  /** Takes it out of the top layer and stops measuring. Safe to call more than once. */
  close(): void;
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

/** `position-area` for a side and an alignment: the same placement the measured path computes. */
export function positionArea(side: FloatingSide, align: FloatingAlign): string {
  if (side === "top" || side === "bottom") {
    const inline =
      align === "center" ? "center" : align === "start" ? "span-inline-end" : "span-inline-start";
    return `${side === "top" ? "block-start" : "block-end"} ${inline}`;
  }
  if (side === "start" || side === "end") {
    const block =
      align === "center" ? "center" : align === "start" ? "span-block-end" : "span-block-start";
    return `${side === "start" ? "inline-start" : "inline-end"} ${block}`;
  }
  const block = align === "center" ? "center" : align === "start" ? "span-bottom" : "span-top";
  return `${side} ${block}`;
}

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
 * In the top layer a `<dialog>` is shown with `showModal()` and `closedby="none"`, its `cancel`
 * refused: Core's Escape handling, and the owner's veto, decide. Any other overlay gets
 * `popover="manual"`: never dismissed by the browser itself, and stacked by the order of opening.
 * On the fallback path a `<dialog>` gets the `open` attribute, and nothing else changes.
 *
 * `data-wui-layer` on the content says which path it took (`modal`, `popover`, `fallback`), and
 * `data-wui-position` how it is placed (`anchor`, `measured`), for a stylesheet.
 */
export function openLayer(content: HTMLElement, options: LayerOptions = {}): Layer {
  const support = layerSupport(content);
  const document = content.ownerDocument;
  const view = document.defaultView;
  const cleanups: (() => void)[] = [];
  let closed = false;

  // The top layer.
  let path: Layer["path"] = "fallback";
  let hide = () => {};
  if (options.modal && isDialog(content) && support.modal) {
    path = "native";
    content.setAttribute("data-wui-layer", "modal");
    // The browser closes nothing on its own (where it understands this)...
    content.setAttribute("closedby", "none");
    // ...and where it does not, its close request is refused: Core heard the Escape already.
    const refuse = (event: Event) => event.preventDefault();
    const dismissed = () => {
      if (!closed) options.onDismiss?.();
    };
    content.addEventListener("cancel", refuse);
    content.addEventListener("close", dismissed);
    cleanups.push(() => {
      content.removeEventListener("cancel", refuse);
      content.removeEventListener("close", dismissed);
    });
    if (!content.open) content.showModal();
    hide = () => {
      if (content.open) content.close();
    };
  } else if (support.popover) {
    path = "native";
    content.setAttribute("data-wui-layer", "popover");
    if (content.getAttribute("popover") !== "manual") content.setAttribute("popover", "manual");
    // A non-modal `<dialog>` is shown, too: the stylesheet hides one without `open`.
    const opened = isDialog(content) && !content.hasAttribute("open");
    if (opened) content.setAttribute("open", "");
    if (!popoverOpen(content)) content.showPopover();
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
  }

  // An on-screen keyboard: the part of the layout viewport the visual viewport has lost at its
  // bottom, for a modal's stylesheet to keep the content (and its focused field) above.
  const visual = view?.visualViewport;
  if (options.modal && visual !== null && visual !== undefined && view !== null) {
    const keyboard = () => {
      const lost = view.innerHeight - (visual.height + visual.offsetTop);
      if (lost > 1) content.style.setProperty("--wui-keyboard-inset", `${Math.round(lost)}px`);
      else content.style.removeProperty("--wui-keyboard-inset");
    };
    visual.addEventListener("resize", keyboard);
    visual.addEventListener("scroll", keyboard);
    cleanups.push(() => {
      visual.removeEventListener("resize", keyboard);
      visual.removeEventListener("scroll", keyboard);
    });
    keyboard();
  }

  // The placement.
  const anchor =
    typeof options.anchor === "string"
      ? document.getElementById(options.anchor)
      : (options.anchor ?? null);
  const side = options.side ?? "bottom";
  const align = options.align ?? "start";
  const offset = options.offset ?? 8;
  const style = content.style;
  let placement: Layer["placement"] = "none";
  let update = () => {};
  if (anchor !== null && support.anchor && "style" in anchor) {
    placement = "anchor";
    const name = anchorNameOf(anchor as HTMLElement);
    style.setProperty("position", "fixed");
    style.setProperty("position-anchor", name);
    style.setProperty("inset", "auto");
    style.setProperty("margin", "0");
    style.setProperty(gapMargin(side), `${offset}px`);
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
    update = () => {
      if (closed) return;
      const box: RectLike = (() => {
        const rect = anchor.getBoundingClientRect();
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
    };
    const listen = { capture: true, passive: true } as const;
    view.addEventListener("resize", update);
    document.addEventListener("scroll", update, listen);
    cleanups.push(() => {
      view.removeEventListener("resize", update);
      document.removeEventListener("scroll", update, listen);
    });
    if (typeof view.ResizeObserver === "function") {
      const observer = new view.ResizeObserver(() => update());
      observer.observe(anchor);
      observer.observe(content);
      cleanups.push(() => observer.disconnect());
    }
    update();
  }
  if (placement !== "none") content.setAttribute("data-wui-position", placement);
  else content.removeAttribute("data-wui-position");
  if (placement === "anchor")
    content.setAttribute("data-side", physicalSide(side, readRtl(anchor)));

  return {
    path,
    placement,
    update,
    close() {
      if (closed) return;
      closed = true;
      for (const cleanup of cleanups.splice(0)) cleanup();
      hide();
    },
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
  if (id === "") return null;
  const quoted = `"${id.replace(/["\\]/g, "\\$&")}"`;
  const document = content.ownerDocument;
  return (
    document.querySelector(`[aria-controls~=${quoted}]`) ??
    document.querySelector(`[aria-describedby~=${quoted}]`)
  );
}
