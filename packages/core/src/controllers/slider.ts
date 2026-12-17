import { isPartElement, ownParts, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, prevent } from "./shared";

export type SliderOrientation = "horizontal" | "vertical";
export type SliderDirection = "ltr" | "rtl";

/** A point on the page, in the coordinates a pointer event gives (`clientX`, `clientY`). */
export interface SliderPoint {
  x: number;
  y: number;
}

/** A box on the page, in the same coordinates: what `getBoundingClientRect()` gives. */
export interface SliderRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SliderState {
  /** The thumbs' values, low to high, while the slider holds them itself. */
  values: readonly number[];
  /** The thumb a pointer is dragging, if any. */
  dragging: number | null;
  /** The thumb under the pointer or holding focus, if any. */
  hovered: number | null;
}

/** A value, or a function that reads it afresh: for an option the owner can change. */
type Live<T> = T | (() => T);

export interface SliderOptions {
  id: string;
  /** The lowest value. @default 0 */
  min?: Live<number>;
  /** The highest value. @default 100 */
  max?: Live<number>;
  /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. @default 1 */
  step?: Live<number>;
  /** The thumbs' values at first, one per thumb, when the slider holds them itself. @default [min] */
  defaultValue?: readonly number[];
  /**
   * The owner's values, for an owner that holds them itself. While this returns an array, the
   * slider shows exactly that and changes nothing on its own: a move only reports the values it
   * asks for, through `onValueChange`.
   */
  value?: () => readonly number[] | undefined;
  /** Called with all the thumbs' values, low to high, whenever a thumb is moved. */
  onValueChange?: (value: readonly number[]) => void;
  disabled?: Live<boolean>;
  /** @default "horizontal" */
  orientation?: Live<SliderOrientation>;
  /** Names the slider; a slider of two thumbs names them its minimum and maximum. */
  label?: Live<string | undefined>;
  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  formatValueText?: (value: number) => string | undefined;
  /**
   * Measures an element: its box on the page. Core does not measure the page itself; it asks for
   * the track's box when a pointer presses or drags, and ignores the pointer without it.
   */
  measure?: (element: unknown) => SliderRect | undefined;
  /**
   * Reads the writing direction an element is laid out in. Right to left mirrors a horizontal
   * slider: its start is on the right, and the left and right arrow keys follow what the eye sees.
   * @default left to right
   */
  direction?: (element: unknown) => SliderDirection;
}

export interface SliderController extends Controller<SliderState> {
  /** The thumbs' values, low to high: the owner's while it holds them. */
  getValues(): readonly number[];
  /**
   * Moves one thumb to `value`, kept within bounds. The thumbs stay in order: a thumb moved past
   * its neighbour changes places with it. Returns where the moved value landed.
   */
  setThumbValue(index: number, value: number): number;
  /** The value a point on the track stands for, snapped to the step and kept within bounds. */
  valueAt(point: SliderPoint, track: SliderRect, direction?: SliderDirection): number;
  /** A pointer presses the track: the nearest thumb jumps to it, and follows the pointer. */
  startDrag(point: SliderPoint, track: SliderRect, direction?: SliderDirection): void;
  /** The pointer moves on: the thumb being dragged follows it. */
  dragTo(point: SliderPoint, track: SliderRect, direction?: SliderDirection): void;
  endDrag(): void;
  /** How far along the track a value sits, in percent of its length. */
  percent(value: number): number;
  /** A value as words: `formatValueText`'s, or the number. */
  formatValue(value: number): string;
  /** Whether a thumb is under the pointer, holds focus, or is being dragged. */
  isThumbActive(index: number): boolean;
  getRootProps(): WeiDOMProps;
  getTrackProps(): WeiDOMProps;
  getRangeProps(): WeiDOMProps;
  getThumbProps(index: number): WeiDOMProps;
  getTooltipProps(): WeiDOMProps;
  getMarkProps(value: number): WeiDOMProps;
  getHiddenInputProps(name?: string): WeiDOMProps;
}

function live<T>(value: Live<T>): T {
  return typeof value === "function" ? (value as () => T)() : value;
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}

/** Digits after the point, so that steps of 0.1 add up to 0.3 and not 0.30000000000000004. */
function decimals(value: number): number {
  const match = /(?:\.(\d+))?(?:e-(\d+))?$/i.exec(String(value));
  return (match?.[1]?.length ?? 0) + Number(match?.[2] ?? 0);
}

function roundTo(value: number, digits: number): number {
  return Number.isFinite(value) ? Number(value.toFixed(Math.min(digits, 100))) : value;
}

/** What Core reads off a pointer event, structurally: it names no DOM type. */
interface PointerFields {
  clientX?: unknown;
  clientY?: unknown;
  buttons?: unknown;
  pointerId?: unknown;
}

interface PointerCaptureTarget {
  setPointerCapture(pointerId: number): void;
}

function pointOf(event: WeiUIEvent): SliderPoint | undefined {
  const { clientX, clientY } = event as WeiUIEvent & PointerFields;
  return typeof clientX === "number" && typeof clientY === "number"
    ? { x: clientX, y: clientY }
    : undefined;
}

/** Keeps the pointer's moves coming to the element it pressed, wherever the pointer goes. */
function capturePointer(event: WeiUIEvent): void {
  const { currentTarget, pointerId } = event as WeiUIEvent & PointerFields;
  const target = currentTarget as Partial<PointerCaptureTarget> | null | undefined;
  // Not every environment can capture a pointer (a test DOM, for one): dragging still works
  // while the pointer stays over the element.
  if (typeof pointerId === "number" && typeof target?.setPointerCapture === "function")
    target.setPointerCapture(pointerId);
}

export function createSliderController(options: SliderOptions): SliderController {
  const ids = createIds("slider", options.id);
  const min = () => live(options.min ?? 0);
  const max = () => live(options.max ?? 100);
  const step = () => live(options.step ?? 1);
  const disabled = () => live(options.disabled ?? false);
  const orientation = () => live(options.orientation ?? "horizontal");
  const store = createStore<SliderState>({
    values: options.defaultValue ?? [min()],
    dragging: null,
    hovered: null,
  });
  const getValues = () => options.value?.() ?? store.getState().values;

  const update = (patch: Partial<SliderState>) => {
    const state = store.getState();
    const changed = (Object.keys(patch) as (keyof SliderState)[]).some(
      (key) => patch[key] !== state[key],
    );
    if (changed) store.setState({ ...state, ...patch });
  };

  /** Reports the values asked for; keeps them, and `patch`, unless the owner holds the values. */
  const commit = (values: readonly number[], patch: Partial<SliderState> = {}) => {
    update(options.value?.() === undefined ? { ...patch, values } : patch);
    options.onValueChange?.(values);
  };

  /** The values with thumb `index` moved to `value`, in order, and where that thumb landed. */
  const place = (index: number, value: number) => {
    const thumbs = getValues().map((current, at) => ({
      value: at === index ? clamp(value, min(), max()) : current,
      moved: at === index,
    }));
    // A stable sort: thumbs of equal value keep their order, so a tie never swaps them.
    thumbs.sort((a, b) => a.value - b.value);
    return { values: thumbs.map((thumb) => thumb.value), index: thumbs.findIndex((t) => t.moved) };
  };

  const setThumbValue = (index: number, value: number) => {
    if (index < 0 || index >= getValues().length) return -1;
    const placed = place(index, value);
    commit(placed.values);
    return placed.index;
  };

  const percent = (value: number) => {
    const low = min();
    const span = max() - low;
    return span > 0 ? ((value - low) / span) * 100 : 0;
  };

  const valueAt = (point: SliderPoint, track: SliderRect, direction: SliderDirection = "ltr") => {
    let fraction: number;
    if (orientation() === "vertical") {
      // A vertical slider grows upwards: its start is at the bottom.
      fraction = track.height > 0 ? 1 - (point.y - track.top) / track.height : 0;
    } else {
      const along = track.width > 0 ? (point.x - track.left) / track.width : 0;
      fraction = direction === "rtl" ? 1 - along : along;
    }
    const low = min();
    const size = step();
    const raw = low + clamp(fraction, 0, 1) * (max() - low);
    const snapped = size > 0 ? low + Math.round((raw - low) / size) * size : raw;
    return clamp(roundTo(snapped, Math.max(decimals(low), decimals(size))), low, max());
  };

  const startDrag = (point: SliderPoint, track: SliderRect, direction?: SliderDirection) => {
    const values = getValues();
    if (disabled() || values.length === 0) return;
    const target = valueAt(point, track, direction);
    // The nearest thumb takes the press; of two as near, the first.
    const nearest = values.reduce(
      (best, value, index) =>
        Math.abs(target - value) < Math.abs(target - (values[best] ?? value)) ? index : best,
      0,
    );
    const placed = place(nearest, target);
    commit(placed.values, { dragging: placed.index });
  };

  const dragTo = (point: SliderPoint, track: SliderRect, direction?: SliderDirection) => {
    const index = store.getState().dragging;
    if (index === null || disabled()) return;
    // The dragged thumb may pass another; it is followed to where it lands, so it keeps going.
    const placed = place(index, valueAt(point, track, direction));
    commit(placed.values, { dragging: placed.index });
  };

  const endDrag = () => update({ dragging: null });

  /** The value a key asks of a thumb now at `current`, or nothing for a key that is not ours. */
  const keyTarget = (event: WeiUIEvent, current: number): number | undefined => {
    const size = step();
    const mirrored =
      orientation() === "horizontal" && options.direction?.(event.currentTarget) === "rtl";
    const by = (steps: number) =>
      roundTo(current + steps * size, Math.max(decimals(current), decimals(size)));
    switch (event.key) {
      case "ArrowUp":
        return by(1);
      case "ArrowDown":
        return by(-1);
      case "ArrowRight":
        return by(mirrored ? -1 : 1);
      case "ArrowLeft":
        return by(mirrored ? 1 : -1);
      case "PageUp":
        return by(10);
      case "PageDown":
        return by(-10);
      case "Home":
        return min();
      case "End":
        return max();
      default:
        return undefined;
    }
  };

  /** The track's box and the direction it runs, read for a pointer event on the root. */
  const measureTrack = (event: WeiUIEvent) => {
    const root = event.currentTarget;
    if (!isPartElement(root)) return undefined;
    const [track] = ownParts(root, "slider", "track");
    const rect = track === undefined ? undefined : options.measure?.(track);
    return rect && { rect, direction: options.direction?.(root) };
  };

  const hover = (index: number) => update({ hovered: index });
  const leave = (index: number) => {
    if (store.getState().hovered === index) update({ hovered: null });
  };

  const thumbLabel = (index: number, count: number) => {
    const label = live(options.label);
    if (!label) return "Slider";
    if (count < 2) return label;
    if (index === 0) return `${label} minimum`;
    return index === count - 1 ? `${label} maximum` : `${label} ${index + 1}`;
  };

  /** Where a point along the track sits, as the logical inset that places it there. */
  const at = (value: number) =>
    orientation() === "vertical"
      ? { insetBlockEnd: `${percent(value)}%` }
      : { insetInlineStart: `${percent(value)}%` };

  return {
    ...baseController(store),
    getValues,
    setThumbValue,
    valueAt,
    startDrag,
    dragTo,
    endDrag,
    percent,
    formatValue: (value) => options.formatValueText?.(value) ?? String(value),
    isThumbActive: (index) => {
      const { hovered, dragging } = store.getState();
      return hovered === index || dragging === index;
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("slider", "root", { orientation: orientation() }),
        id: ids.root,
        // "true", not semanticPart's empty value: the attribute's value is part of the contract.
        "data-disabled": disabled() ? "true" : undefined,
      },
      listeners: {
        pointerdown: (event) => {
          if (disabled()) return;
          const point = pointOf(event);
          const track = measureTrack(event);
          if (point === undefined || track === undefined) return;
          startDrag(point, track.rect, track.direction);
          capturePointer(event);
        },
        pointermove: (event) => {
          // A pointer that moves with no button held is not dragging, whatever came before.
          const { buttons } = event as WeiUIEvent & PointerFields;
          if (store.getState().dragging === null || buttons === 0) return;
          const point = pointOf(event);
          const track = measureTrack(event);
          if (point !== undefined && track !== undefined)
            dragTo(point, track.rect, track.direction);
        },
        pointerup: endDrag,
        pointercancel: endDrag,
      },
    }),
    getTrackProps: () => ({
      attributes: semanticPart("slider", "track", { orientation: orientation() }),
    }),
    getRangeProps: () => {
      const values = getValues();
      const first = values[0] ?? min();
      const last = values[values.length - 1] ?? first;
      // One thumb fills from the start; several fill between the outermost.
      const start = values.length > 1 ? percent(first) : 0;
      const end = percent(last);
      return {
        attributes: semanticPart("slider", "range", { orientation: orientation() }),
        style:
          orientation() === "vertical"
            ? { insetBlockEnd: `${start}%`, blockSize: `${end - start}%` }
            : { insetInlineStart: `${start}%`, inlineSize: `${end - start}%` },
      };
    },
    getThumbProps: (index) => {
      const values = getValues();
      const value = values[index] ?? min();
      const off = disabled();
      return {
        attributes: {
          ...semanticPart("slider", "thumb", { orientation: orientation(), disabled: off }),
          role: "slider",
          tabindex: off ? -1 : 0,
          "aria-valuenow": value,
          "aria-valuemin": min(),
          "aria-valuemax": max(),
          "aria-valuetext": options.formatValueText?.(value),
          "aria-orientation": orientation(),
          "aria-label": thumbLabel(index, values.length),
          "aria-disabled": off || undefined,
          "data-thumb": index,
        },
        listeners: {
          keydown: (event) => {
            const current = getValues()[index];
            if (disabled() || current === undefined) return;
            const target = keyTarget(event, current);
            if (target === undefined) return;
            prevent(event);
            setThumbValue(index, target);
          },
          pointerenter: () => hover(index),
          pointerleave: () => leave(index),
          focus: () => hover(index),
          blur: () => leave(index),
        },
        style: at(value),
      };
    },
    getTooltipProps: () => ({
      attributes: { ...semanticPart("slider", "tooltip"), role: "tooltip", "aria-hidden": true },
    }),
    getMarkProps: (value) => ({
      attributes: {
        ...semanticPart("slider", "mark", { orientation: orientation() }),
        "aria-hidden": "true",
      },
      style: at(value),
    }),
    getHiddenInputProps: (name) => ({
      attributes: {
        ...semanticPart("slider", "hiddenInput"),
        type: "hidden",
        name,
        value: getValues().join(","),
      },
    }),
  };
}
