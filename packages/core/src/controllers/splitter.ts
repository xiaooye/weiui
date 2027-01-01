import {
  isPartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  capturePointer,
  clamp,
  type Live,
  live,
  type Point,
  pointOf,
  prevent,
  type Rect,
  sameNumbers,
} from "./shared";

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
  /**
   * The panel's name, which the separator after it takes (the window splitter pattern names a
   * separator after the panel it resizes). Without one, the separator is named by the panel's
   * own content.
   */
  label?: string;
}

/** A point on the page, in the coordinates a pointer event gives (`clientX`, `clientY`). */
export type SplitterPoint = Point;

/** A box on the page, in the same coordinates: what `getBoundingClientRect()` gives. */
export type SplitterRect = Rect;

export interface SplitterState {
  /** One size per panel, in percent, while the splitter holds them itself. */
  sizes: readonly number[];
}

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
/** Pixels a held pointer may move on a separator and still be a click, not a drag. */
const DRAG_SLOP = 3;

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

export function createSplitterController(options: SplitterOptions): SplitterController {
  const ids = createIds("splitter", options.id);
  const orientation = () => live(options.orientation ?? "horizontal");
  const defaultSizes = () => live(options.defaultSizes);
  const store = createStore<SplitterState>({
    sizes: initialSizes(options.panels(), defaultSizes()),
  });
  /** Where a drag started: what a pointer move is measured from. Nothing renders from it. */
  let drag: { boundary: number; start: number; sizes: readonly number[] } | null = null;
  /** Whether the pointer moved while held on a separator: its release is then no click. */
  let dragged = false;
  let press: { id: unknown; start: Point; boundary: number } | undefined;
  /** The sizes before the last step a click made: what a double click's second click restores. */
  let beforeStep: readonly number[] | undefined;
  /** A collapsed panel's size before it collapsed, so that it can be restored. */
  const beforeCollapse = new Map<number, number>();
  /** The last sizes reported. */
  let reported: readonly number[] | undefined;

  const getSizes = () => {
    const held = options.sizes?.();
    if (held !== undefined) return held;
    const own = store.getState().sizes;
    const panels = options.panels();
    // Panels came or went since the sizes were set: they start over, one size per panel.
    return own.length === panels.length ? own : initialSizes(panels, defaultSizes());
  };

  const commit = (sizes: readonly number[]) => {
    reported = sizes;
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
    dragged = false;
  };

  const dragTo = (point: SplitterPoint, root: SplitterRect, direction?: SplitterDirection) => {
    if (drag === null) return;
    const length = orientation() === "vertical" ? root.height : root.width;
    if (length <= 0) return;
    const moved = along(point, root, direction) - drag.start;
    // Past a hand's tremor, the press is a drag: its release is no click on the separator.
    if (Math.abs(moved) > DRAG_SLOP) dragged = true;
    const delta = (moved / length) * 100;
    const next = moveBoundary(drag.sizes, options.panels(), drag.boundary, delta);
    // Held at a bound, or moved across its axis: the same sizes are no news, once they show.
    if (sameNumbers(next, reported) && sameNumbers(next, getSizes())) return;
    commit(next);
  };

  const endDrag = () => {
    drag = null;
  };

  const cancelPress = (event: WeiUIEvent) => {
    const id = (event as WeiUIEvent & { pointerId?: unknown }).pointerId;
    if (!press || (id !== undefined && press.id !== id)) return;
    press = undefined;
    // A resize is applied on each deliberate move. A canceled drag stops there,
    // with no click step. Undo only the incidental movement of a pending click.
    if (!dragged && drag !== null) commit(drag.sizes);
    dragged = true;
    beforeStep = undefined;
    endDrag();
  };

  // The separator's visible bounds are narrower than its pseudo-element hit area. Hit-test the
  // actual page when possible, since pointer capture retargets the release to the separator.
  const onHandle = (event: WeiUIEvent, point: Point) => {
    const handle = event.currentTarget as
      | {
          ownerDocument?: { elementFromPoint(x: number, y: number): unknown };
          contains?(node: unknown): boolean;
        }
      | undefined;
    const hit = handle?.ownerDocument?.elementFromPoint?.(point.x, point.y);
    if (handle?.ownerDocument?.elementFromPoint)
      return handle === hit || handle.contains?.(hit) === true;
    // With no page hit-test, measure travel from the known hit rather than the
    // visible bar. Its expanded target can extend well beyond that box.
    return !!press && Math.hypot(point.x - press.start.x, point.y - press.start.y) <= DRAG_SLOP;
  };

  /**
   * A click on a separator, with no drag: one step towards the side of it that was pressed, so
   * that one pointer resizes without dragging (WCAG 2.5.7). The second click of a double click
   * takes the first one's step back: a double click collapses, and does not also resize.
   */
  const stepByClick = (boundary: number, event: WeiUIEvent) => {
    const handle = event.currentTarget;
    const point = pointOf(event);
    const rect = isPartElement(handle) ? options.measure?.(handle) : undefined;
    if (dragged || point === undefined || rect === undefined) return;
    const panels = options.panels();
    const collapses = panels[boundary]?.collapsible || panels[boundary + 1]?.collapsible;
    if (collapses && (event as WeiUIEvent & { detail?: number }).detail === 2) {
      if (beforeStep !== undefined) commit(beforeStep);
      beforeStep = undefined;
      return;
    }
    const vertical = orientation() === "vertical";
    const centre = vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
    const mirrored = !vertical && options.direction?.(handle) === "rtl";
    const offset = vertical ? point.y - centre : mirrored ? centre - point.x : point.x - centre;
    // The very middle (and a page with no layout, where every point is the corner) is no side.
    if (offset === 0) return;
    beforeStep = getSizes();
    resize(boundary, offset > 0 ? KEY_STEP : -KEY_STEP);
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
          // What the separator after it names itself by, and controls.
          id: ids.part(`panel-${index}`),
          "data-panel-index": index,
          "data-collapsible": options.panels()[index]?.collapsible ? "" : undefined,
          // Closed to nothing, it is out of sight: what is in it is out of reach too, by keyboard and
          // to assistive technology. The separator still reads its name from it.
          inert: size === 0 || undefined,
        },
        style: orientation() === "vertical" ? { height: `${size}%` } : { width: `${size}%` },
      };
    },
    getHandleProps: (boundary) => {
      const panel = options.panels()[boundary];
      // The separator resizes the panel before it: it is named after that panel and controls it.
      const resized = ids.part(`panel-${boundary}`);
      return {
        attributes: {
          ...semanticPart("splitter", "handle", { orientation: orientation() }),
          role: "separator",
          "aria-controls": resized,
          ...(panel?.label ? { "aria-label": panel.label } : { "aria-labelledby": resized }),
          // The separator runs across the splitter's axis: side-by-side panels have a vertical one.
          "aria-orientation": orientation() === "horizontal" ? "vertical" : "horizontal",
          "aria-valuenow": Math.round(getSizes()[boundary] ?? 0),
          "aria-valuemin": panel?.minSize,
          "aria-valuemax": panel?.maxSize,
          tabindex: 0,
          "data-boundary-index": boundary,
        },
        listeners: {
          pointerdown: (event) => {
            const { button, pointerId } = event as WeiUIEvent & {
              button?: unknown;
              pointerId?: unknown;
            };
            if (press || (button !== undefined && button !== 0)) return;
            const point = pointOf(event);
            const root = measureRoot(event);
            if (point === undefined || root === undefined) return;
            press = { id: pointerId, start: point, boundary };
            startDrag(boundary, point, root.rect, root.direction);
            capturePointer(event);
          },
          pointermove: (event) => {
            const { buttons, pointerId } = event as WeiUIEvent & {
              buttons?: unknown;
              pointerId?: unknown;
            };
            if (!press || press.id !== pointerId || press.boundary !== boundary || drag === null)
              return;
            if (buttons === 0) {
              cancelPress(event);
              return;
            }
            const point = pointOf(event);
            const root = measureRoot(event);
            if (point === undefined || root === undefined) return;
            const moved =
              orientation() === "vertical" ? point.y - press.start.y : point.x - press.start.x;
            if (dragged || Math.abs(moved) > DRAG_SLOP) beforeStep = undefined;
            dragTo(point, root.rect, root.direction);
          },
          pointerup: (event) => {
            if (!press || press.id !== (event as WeiUIEvent & { pointerId?: unknown }).pointerId)
              return;
            const point = pointOf(event);
            if (!dragged && (!point || !onHandle(event, point))) {
              if (drag) commit(drag.sizes);
              dragged = true;
              beforeStep = undefined;
            }
            press = undefined;
            endDrag();
          },
          pointercancel: cancelPress,
          lostpointercapture: cancelPress,
          keydown: (event) => {
            // Enter collapses or restores a collapsible panel beside the separator, as the window
            // splitter pattern has it; with none beside it, Enter is left alone.
            if (event.key === "Enter") {
              const panels = options.panels();
              if (!panels[boundary]?.collapsible && !panels[boundary + 1]?.collapsible) return;
              prevent(event);
              toggleCollapse(boundary);
              return;
            }
            const delta = keyDelta(event);
            if (delta === undefined) return;
            prevent(event);
            resize(boundary, delta);
          },
          click: (event) => stepByClick(boundary, event),
          dblclick: () => {
            if (!dragged) toggleCollapse(boundary);
          },
        },
      };
    },
  };
}
