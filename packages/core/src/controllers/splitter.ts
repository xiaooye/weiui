import {
  isPartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, prevent } from "./shared";

export type SplitterOrientation = "horizontal" | "vertical";
export type SplitterDirection = "ltr" | "rtl";

/** What a panel allows of its size, in percent of the whole. */
export interface SplitterPanelConstraints {
  minSize: number;
  maxSize: number;
  /** The panel's size at first; panels without one share what the others leave. */
  defaultSize?: number;
  /** Whether a double click on a separator beside it collapses it, and a second restores it. */
  collapsible?: boolean;
  /** Its size collapsed. @default 0 */
  collapsedSize?: number;
}

/** A point on the page, in the coordinates a pointer event gives (`clientX`, `clientY`). */
export interface SplitterPoint {
  x: number;
  y: number;
}

/** A box on the page, in the same coordinates: what `getBoundingClientRect()` gives. */
export interface SplitterRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SplitterState {
  /** One size per panel, in percent, while the splitter holds them itself. */
  sizes: readonly number[];
}

/** A value, or a function that reads it afresh: for an option the owner can change. */
type Live<T> = T | (() => T);

export interface SplitterOptions {
  id: string;
  /** The panels, in order: read whenever needed, so panels can come and go. */
  panels: () => readonly SplitterPanelConstraints[];
  /** `"horizontal"` sets the panels side by side; `"vertical"`, one above the other. */
  orientation?: Live<SplitterOrientation>;
  /**
   * The sizes at first, in percent, one per panel. Without them, or when the number of panels
   * changes, each panel takes its `defaultSize` and the rest share what is left evenly.
   */
  defaultSizes?: Live<readonly number[] | undefined>;
  /**
   * The owner's sizes, for an owner that holds them itself. While this returns an array, the
   * splitter shows exactly that and changes nothing on its own: a move only reports the sizes it
   * asks for, through `onSizesChange`.
   */
  sizes?: () => readonly number[] | undefined;
  onSizesChange?: (sizes: readonly number[]) => void;
  /**
   * Measures an element: its box on the page. Core does not measure the page itself; it asks for
   * the splitter's box while a separator is dragged, and ignores the pointer without it.
   */
  measure?: (element: unknown) => SplitterRect | undefined;
  /**
   * Reads the writing direction an element is laid out in. Right to left, side-by-side panels run
   * from the right: a separator follows the pointer and the arrow keys as the eye sees them.
   * @default left to right
   */
  direction?: (element: unknown) => SplitterDirection;
}

export interface SplitterController extends Controller<SplitterState> {
  /** One size per panel, in percent: the owner's while it holds them. */
  getSizes(): readonly number[];
  /**
   * Moves separator `boundary` — between panel `boundary` and the next — by `delta` percent,
   * growing the panel before it. Both panels stay within their bounds; the others do not move.
   */
  resize(boundary: number, delta: number): void;
  /** Collapses the collapsible panel beside separator `boundary`, or restores it. */
  toggleCollapse(boundary: number): void;
  /** A pointer presses separator `boundary`, at `point` in the splitter's box. */
  startDrag(
    boundary: number,
    point: SplitterPoint,
    root: SplitterRect,
    direction?: SplitterDirection,
  ): void;
  /** The pointer moves on: the separator follows it. */
  dragTo(point: SplitterPoint, root: SplitterRect, direction?: SplitterDirection): void;
  endDrag(): void;
  getRootProps(): WeiDOMProps;
  getPanelProps(index: number): WeiDOMProps;
  getHandleProps(boundary: number): WeiDOMProps;
}

/** How far an arrow key moves a separator, in percent. */
const KEY_STEP = 5;

function live<T>(value: Live<T>): T {
  return typeof value === "function" ? (value as () => T)() : value;
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** Each panel's `defaultSize` where it has one; the others share what is left evenly. */
function initialSizes(
  panels: readonly SplitterPanelConstraints[],
  defaultSizes: readonly number[] | undefined,
): readonly number[] {
  if (defaultSizes && defaultSizes.length === panels.length) return [...defaultSizes];
  const given = panels.reduce((sum, panel) => sum + (panel.defaultSize ?? 0), 0);
  const open = panels.filter((panel) => panel.defaultSize === undefined).length;
  const share = open > 0 ? Math.max(0, 100 - given) / open : 0;
  return panels.map((panel) => panel.defaultSize ?? share);
}

/**
 * Moves the boundary between panel `boundary` and the next by `delta` percent. Both panels stay
 * within their bounds: what one cannot take is handed back to the other.
 */
function moveBoundary(
  sizes: readonly number[],
  panels: readonly SplitterPanelConstraints[],
  boundary: number,
  delta: number,
): readonly number[] {
  const before = panels[boundary];
  const after = panels[boundary + 1];
  if (before === undefined || after === undefined) return [...sizes];
  const first = sizes[boundary] ?? 0;
  const second = sizes[boundary + 1] ?? 0;
  const grown = clamp(first + delta, before.minSize, before.maxSize);
  const rest = first + second - grown;
  const kept = clamp(rest, after.minSize, after.maxSize);
  // Only when both panels are at their bounds can the first be pushed past its own: keep it in.
  const settled = clamp(grown + (rest - kept), before.minSize, before.maxSize);
  const next = [...sizes];
  next[boundary] = settled;
  next[boundary + 1] = kept;
  return next;
}

/** What Core reads off a pointer event, structurally: it names no DOM type. */
interface PointerFields {
  clientX?: unknown;
  clientY?: unknown;
  pointerId?: unknown;
}

interface PointerCaptureTarget {
  setPointerCapture(pointerId: number): void;
}

function pointOf(event: WeiUIEvent): SplitterPoint | undefined {
  const { clientX, clientY } = event as WeiUIEvent & PointerFields;
  return typeof clientX === "number" && typeof clientY === "number"
    ? { x: clientX, y: clientY }
    : undefined;
}

/** Keeps the pointer's moves coming to the separator it pressed, wherever the pointer goes. */
function capturePointer(event: WeiUIEvent): void {
  const { currentTarget, pointerId } = event as WeiUIEvent & PointerFields;
  const target = currentTarget as Partial<PointerCaptureTarget> | null | undefined;
  // Not every environment can capture a pointer (a test DOM, for one): dragging still works
  // while the pointer stays over the separator.
  if (typeof pointerId === "number" && typeof target?.setPointerCapture === "function")
    target.setPointerCapture(pointerId);
}

export function createSplitterController(options: SplitterOptions): SplitterController {
  const ids = createIds("splitter", options.id);
  const orientation = () => live(options.orientation ?? "horizontal");
  const defaultSizes = () => live(options.defaultSizes);
  const store = createStore<SplitterState>({
    sizes: initialSizes(options.panels(), defaultSizes()),
  });
  /** Where a drag started: what a pointer move is measured from. Nothing renders from it. */
  let drag: { boundary: number; start: number; sizes: readonly number[] } | null = null;
  /** A collapsed panel's size before it collapsed, so that it can be restored. */
  const beforeCollapse = new Map<number, number>();

  const getSizes = () => {
    const held = options.sizes?.();
    if (held !== undefined) return held;
    const own = store.getState().sizes;
    const panels = options.panels();
    // Panels came or went since the sizes were set: they start over, one size per panel.
    return own.length === panels.length ? own : initialSizes(panels, defaultSizes());
  };

  const commit = (sizes: readonly number[]) => {
    if (options.sizes?.() === undefined) store.setState({ sizes });
    options.onSizesChange?.(sizes);
  };

  const resize = (boundary: number, delta: number) =>
    commit(moveBoundary(getSizes(), options.panels(), boundary, delta));

  const toggleCollapse = (boundary: number) => {
    const panels = options.panels();
    const before = panels[boundary];
    const after = panels[boundary + 1];
    if (before === undefined || after === undefined) return;
    // The panel before the separator is preferred, when both could collapse.
    const target = before.collapsible ? boundary : after.collapsible ? boundary + 1 : -1;
    const panel = panels[target];
    const sizes = getSizes();
    const size = sizes[target];
    if (panel === undefined || size === undefined) return;
    const sibling = target === boundary ? boundary + 1 : boundary;
    const collapsedSize = panel.collapsedSize ?? 0;
    let next: number;
    if (size <= collapsedSize) {
      next = beforeCollapse.get(target) ?? panel.minSize;
    } else {
      beforeCollapse.set(target, size);
      next = collapsedSize;
    }
    const resized = [...sizes];
    resized[target] = next;
    resized[sibling] = (sizes[sibling] ?? 0) - (next - size);
    commit(resized);
  };

  /** How far along the splitter a point is, in pixels from where its panels start. */
  const along = (point: SplitterPoint, root: SplitterRect, direction?: SplitterDirection) => {
    if (orientation() === "vertical") return point.y - root.top;
    return direction === "rtl" ? root.left + root.width - point.x : point.x - root.left;
  };

  const startDrag = (
    boundary: number,
    point: SplitterPoint,
    root: SplitterRect,
    direction?: SplitterDirection,
  ) => {
    drag = { boundary, start: along(point, root, direction), sizes: getSizes() };
  };

  const dragTo = (point: SplitterPoint, root: SplitterRect, direction?: SplitterDirection) => {
    if (drag === null) return;
    const length = orientation() === "vertical" ? root.height : root.width;
    if (length <= 0) return;
    const delta = ((along(point, root, direction) - drag.start) / length) * 100;
    commit(moveBoundary(drag.sizes, options.panels(), drag.boundary, delta));
  };

  const endDrag = () => {
    drag = null;
  };

  /** The splitter's box and the direction it runs, read for a pointer event on a separator. */
  const measureRoot = (event: WeiUIEvent) => {
    const handle = event.currentTarget;
    const root = isPartElement(handle) ? handle.closest(partSelector("splitter", "root")) : null;
    const rect = root ? options.measure?.(root) : undefined;
    return rect && { rect, direction: options.direction?.(root) };
  };

  /** The change a key asks of a separator, or nothing for a key that is not ours. */
  const keyDelta = (event: WeiUIEvent): number | undefined => {
    const mirrored =
      orientation() === "horizontal" && options.direction?.(event.currentTarget) === "rtl";
    switch (event.key) {
      case "ArrowDown":
        return KEY_STEP;
      case "ArrowUp":
        return -KEY_STEP;
      case "ArrowRight":
        return mirrored ? -KEY_STEP : KEY_STEP;
      case "ArrowLeft":
        return mirrored ? KEY_STEP : -KEY_STEP;
      default:
        return undefined;
    }
  };

  return {
    ...baseController(store),
    getSizes,
    resize,
    toggleCollapse,
    startDrag,
    dragTo,
    endDrag,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("splitter", "root", { orientation: orientation() }),
        id: ids.root,
      },
    }),
    getPanelProps: (index) => {
      const size = getSizes()[index] ?? 0;
      return {
        attributes: {
          ...semanticPart("splitter", "panel", { orientation: orientation() }),
          "data-panel-index": index,
          "data-collapsible": options.panels()[index]?.collapsible ? "true" : undefined,
        },
        style: orientation() === "vertical" ? { height: `${size}%` } : { width: `${size}%` },
      };
    },
    getHandleProps: (boundary) => {
      const panel = options.panels()[boundary];
      return {
        attributes: {
          ...semanticPart("splitter", "handle", { orientation: orientation() }),
          role: "separator",
          "aria-orientation": orientation(),
          "aria-valuenow": Math.round(getSizes()[boundary] ?? 0),
          "aria-valuemin": panel?.minSize,
          "aria-valuemax": panel?.maxSize,
          tabindex: 0,
          "data-boundary-index": boundary,
        },
        listeners: {
          pointerdown: (event) => {
            const point = pointOf(event);
            const root = measureRoot(event);
            if (point === undefined || root === undefined) return;
            startDrag(boundary, point, root.rect, root.direction);
            capturePointer(event);
          },
          pointermove: (event) => {
            if (drag === null) return;
            const point = pointOf(event);
            const root = measureRoot(event);
            if (point !== undefined && root !== undefined) dragTo(point, root.rect, root.direction);
          },
          pointerup: endDrag,
          pointercancel: endDrag,
          keydown: (event) => {
            const delta = keyDelta(event);
            if (delta === undefined) return;
            prevent(event);
            resize(boundary, delta);
          },
          dblclick: () => toggleCollapse(boundary),
        },
      };
    },
  };
}
