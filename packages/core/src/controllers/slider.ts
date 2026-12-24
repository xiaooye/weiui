import { isPartElement, ownParts, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { type LocalizedOptions, localized, type SliderStrings, sliderStrings } from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  capturePointer,
  clamp,
  DRAG_START_DISTANCE,
  decimals,
  type Live,
  live,
  type Point,
  pointOf,
  prevent,
  type Rect,
  roundTo,
  sameNumbers,
  updateStore,
} from "./shared";

export type SliderOrientation = "horizontal" | "vertical";
export type SliderDirection = "ltr" | "rtl";

/** A point on the page, in the coordinates a pointer event gives (`clientX`, `clientY`). */
export type SliderPoint = Point;

/** A box on the page, in the same coordinates: what `getBoundingClientRect()` gives. */
export type SliderRect = Rect;

export interface SliderState {
  /** The thumbs' values, low to high, while the slider holds them itself. */
  values: readonly number[];
  /** The thumb a pointer is dragging, if any. */
  dragging: number | null;
  /** The thumb under the pointer or holding focus, if any. */
  hovered: number | null;
}

/**
 * A slider's value, in the shape the consumer gives it: a number for one thumb, a list of numbers
 * for several (a range's two, low to high).
 */
export type SliderValue = number | readonly number[];

export interface SliderOptions<Value extends SliderValue = SliderValue>
  extends LocalizedOptions<SliderStrings> {
  id: string;
  /** The lowest value. @default 0 */
  min?: Live<number>;
  /** The highest value. @default 100 */
  max?: Live<number>;
  /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. @default 1 */
  step?: Live<number>;
  /**
   * The value at first, when the slider holds it itself: a number for one thumb, a list for one
   * thumb per value. Its shape is the shape `onValueChange` reports in. @default min (one thumb)
   */
  defaultValue?: Value;
  /**
   * The owner's value, for an owner that holds it itself: a number for one thumb, a list for one
   * thumb per value. While this returns one, the slider shows exactly that and changes nothing on
   * its own: a move only reports the value it asks for, through `onValueChange`. With
   * `onValueCommit`, a thumb being dragged is the exception.
   */
  value?: () => Value | undefined;
  /**
   * Called with the value a move asks for, in the shape the slider was given (`value`, else
   * `defaultValue`): a number for a single slider, every thumb's value, low to high, for a list.
   */
  onValueChange?: (value: Value) => void;
  /**
   * Called with the value a move ended on, as `onValueChange` gives it: once as the pointer lets
   * go, and for each key, when it is not the value the move began with. Not for a press that was
   * canceled. With it, a dragged thumb shows where the pointer is on its own, whoever holds the
   * value: what is costly to follow (seeking, saving) waits for the end.
   */
  onValueCommit?: (value: Value) => void;
  /** @remarks Prevents dragging or using the keyboard to change the value. */
  disabled?: Live<boolean>;
  /** @remarks Sets the slider axis and its corresponding keyboard behavior.  @default "horizontal" */
  orientation?: Live<SliderOrientation>;
  /** Names the slider; a slider of two thumbs names them its minimum and maximum. */
  label?: Live<string | undefined>;
  /**
   * The IDs of the elements that name the slider, over `label`; a slider of two thumbs names them
   * its minimum and maximum after it.
   */
  labelledBy?: Live<string | undefined>;
  /** The IDs of the elements that describe the slider: each thumb's description. */
  describedBy?: Live<string | undefined>;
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

export interface SliderController<Value extends SliderValue = SliderValue>
  extends Controller<SliderState> {
  /** The thumbs' values, low to high: the owner's while it holds them. */
  getValues(): readonly number[];
  /** The value in the shape the slider was given: a number for a single slider, else the list. */
  getValue(): Value;
  /** Whether the slider was given a single number (or nothing), not a list. */
  isSingle(): boolean;
  /**
   * Puts the value the controller holds to `value`, as the runtime learns it from elsewhere (a
   * form's reset). It reports nothing, and keeps it as given.
   */
  syncValue(value: SliderValue): void;
  /**
   * Moves one thumb towards `value`, kept within bounds. The thumbs never cross: a thumb stops at
   * its neighbour, whose value bounds it. Returns the thumb's index (-1 for no such thumb).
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

/** A value as the thumbs' list: a copy, a number as a list of one. */
const listOf = (value: SliderValue): readonly number[] =>
  typeof value === "number" ? [value] : [...value];

/** Which buttons a pointer event says are down. */
interface PointerButtons {
  button?: unknown;
  buttons?: unknown;
  pointerId?: unknown;
}

export function createSliderController<Value extends SliderValue = SliderValue>(
  options: SliderOptions<Value>,
): SliderController<Value> {
  const ids = createIds("slider", options.id);
  const text = localized(sliderStrings, options);
  const min = () => live(options.min ?? 0);
  const max = () => live(options.max ?? 100);
  const step = () => live(options.step ?? 1);
  const disabled = () => live(options.disabled ?? false);
  const orientation = () => live(options.orientation ?? "horizontal");
  const store = createStore<SliderState>({
    values: listOf(options.defaultValue ?? min()),
    dragging: null,
    hovered: null,
  });
  /** A single slider: the owner's value, else the first one, is a number (or was not given). */
  const isSingle = () => typeof (options.value?.() ?? options.defaultValue ?? 0) === "number";
  /** The values a drag began with; and the last ones reported. */
  let origin: readonly number[] | undefined;
  let reported: readonly number[] | undefined;
  /** Whether a dragged thumb shows its own value, which its owner hears of at the end. */
  const previewing = () =>
    options.onValueCommit !== undefined && store.getState().dragging !== null;
  // The owner's single number, as the list of one the thumbs read: the same list while it holds.
  let wrapped: { readonly from: number; readonly values: readonly number[] } | undefined;
  const getValues = (): readonly number[] => {
    const owner = options.value?.();
    if (owner === undefined || previewing()) return store.getState().values;
    if (typeof owner !== "number") return owner;
    if (wrapped?.from !== owner) wrapped = { from: owner, values: [owner] };
    return wrapped.values;
  };
  /** `values` in the slider's shape. */
  const shaped = (values: readonly number[]) =>
    (isSingle() ? (values[0] ?? min()) : values) as Value;

  const update = (patch: Partial<SliderState>) => updateStore(store, patch);

  /**
   * Reports the values asked for; keeps them, and `patch`, unless the owner holds the values and
   * follows each move.
   */
  const commit = (values: readonly number[], patch: Partial<SliderState> = {}) => {
    reported = values;
    const keeps = options.value?.() === undefined || options.onValueCommit !== undefined;
    update(keeps ? { ...patch, values } : patch);
    options.onValueChange?.(shaped(values));
  };
  /** Reports the values a move ended on, when they are not the ones it began with. */
  const settle = (values: readonly number[], from: readonly number[] | undefined) => {
    if (from !== undefined && !sameNumbers(values, from)) options.onValueCommit?.(shaped(values));
  };

  /**
   * The values thumb `index` may take: from the thumb before it to the thumb after it, so that the
   * thumbs never cross (the multi-thumb slider pattern), inside the slider's own bounds.
   */
  const boundsOf = (index: number, values: readonly number[] = getValues()) => ({
    low: index > 0 ? (values[index - 1] ?? min()) : min(),
    high: index < values.length - 1 ? (values[index + 1] ?? max()) : max(),
  });

  /** The values with thumb `index` moved towards `value`, stopping at its neighbours. */
  const place = (index: number, value: number) => {
    const values = getValues();
    const { low, high } = boundsOf(index, values);
    return values.map((current, at) => (at === index ? clamp(value, low, high) : current));
  };

  const setThumbValue = (index: number, value: number) => {
    const before = getValues();
    if (index < 0 || index >= before.length) return -1;
    const next = place(index, value);
    commit(next);
    settle(next, before);
    return index;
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
    // The nearest thumb takes the press; of several as near (thumbs at one value), the last when
    // the press is above them and the first when below, so the one taken can move that way.
    const nearest = values.reduce((best, value, index) => {
      const distance = Math.abs(target - value);
      const bestDistance = Math.abs(target - (values[best] ?? value));
      if (distance < bestDistance) return index;
      return distance === bestDistance && target > value ? index : best;
    }, 0);
    origin = values;
    commit(place(nearest, target), { dragging: nearest });
  };

  const dragTo = (point: SliderPoint, track: SliderRect, direction?: SliderDirection) => {
    const index = store.getState().dragging;
    if (index === null || disabled()) return;
    // The dragged thumb stops at its neighbours: thumbs never cross.
    const next = place(index, valueAt(point, track, direction));
    // Between two steps the pointer asks for the same values again: no news, once they show.
    if (sameNumbers(next, reported) && sameNumbers(next, getValues())) return;
    commit(next);
  };

  const endDrag = () => {
    const values = getValues();
    const from = origin;
    origin = undefined;
    update({ dragging: null });
    settle(values, from);
  };

  let press: { id: unknown; start: Point; moved: boolean; values: readonly number[] } | undefined;
  const cancelPress = (event: WeiUIEvent) => {
    if (!press || press.id !== (event as WeiUIEvent & PointerButtons).pointerId) return;
    const original = press.values;
    press = undefined;
    origin = undefined;
    if (store.getState().dragging !== null) commit(original, { dragging: null });
  };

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

  const insideRoot = (event: WeiUIEvent, point: Point, track: Rect) => {
    const box = options.measure?.(event.currentTarget) ?? track;
    return (
      point.x >= box.left &&
      point.x <= box.left + box.width &&
      point.y >= box.top &&
      point.y <= box.top + box.height
    );
  };

  const hover = (index: number) => update({ hovered: index });
  const leave = (index: number) => {
    if (store.getState().hovered === index) update({ hovered: null });
  };

  const thumbLabel = (index: number, count: number) => {
    const label = live(options.label);
    if (!label) return text.strings().label;
    if (count < 2) return label;
    return text.strings().thumb(label, index + 1, count, text.format());
  };

  /**
   * A thumb's name: by `labelledBy` where it is given (a range's thumb after it, by its own
   * `aria-label`: its minimum or maximum), else by `label`.
   */
  const thumbName = (index: number, count: number) => {
    const labelledBy = live(options.labelledBy);
    if (!labelledBy) return { "aria-label": thumbLabel(index, count) };
    if (count < 2) return { "aria-labelledby": labelledBy };
    return {
      "aria-labelledby": `${labelledBy} ${ids.part(`thumb-${index}`)}`,
      "aria-label": text
        .strings()
        .thumb("", index + 1, count, text.format())
        .trim(),
    };
  };

  /** Where a point along the track sits, as the logical inset that places it there. */
  const at = (value: number) =>
    orientation() === "vertical"
      ? { "inset-block-end": `${percent(value)}%` }
      : { "inset-inline-start": `${percent(value)}%` };

  return {
    ...baseController(store),
    getValues,
    getValue: () => {
      const own = shaped(store.getState().values);
      return previewing() ? own : (options.value?.() ?? own);
    },
    isSingle,
    syncValue: (value) => update({ values: listOf(value) }),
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
        "data-disabled": disabled() ? "" : undefined,
      },
      listeners: {
        pointerdown: (event) => {
          const { button, pointerId } = event as WeiUIEvent & PointerButtons;
          if (disabled() || press || (button !== undefined && button !== 0)) return;
          const point = pointOf(event);
          const track = measureTrack(event);
          if (point === undefined || track === undefined) return;
          press = { id: pointerId, start: point, moved: false, values: [...getValues()] };
          // Preview immediately. A canceled press also reports the original values to controlled owners.
          startDrag(point, track.rect, track.direction);
          capturePointer(event);
        },
        pointermove: (event) => {
          const { buttons, pointerId } = event as WeiUIEvent & PointerButtons;
          if (!press || press.id !== pointerId) return;
          if (disabled()) return cancelPress(event);
          if (buttons === 0) return;
          const point = pointOf(event);
          const track = measureTrack(event);
          if (!point || !track) return;
          if (!press.moved) {
            const along =
              orientation() === "vertical" ? point.y - press.start.y : point.x - press.start.x;
            if (Math.abs(along) < DRAG_START_DISTANCE || !insideRoot(event, point, track.rect))
              return;
            press.moved = true;
          }
          dragTo(point, track.rect, track.direction);
        },
        pointerup: (event) => {
          const id = (event as WeiUIEvent & PointerButtons).pointerId;
          if (!press || (id !== undefined && id !== press.id)) return;
          const point = pointOf(event);
          const track = point && measureTrack(event);
          if (
            disabled() ||
            (point && (!track || (!press.moved && !insideRoot(event, point, track.rect))))
          )
            return cancelPress(event);
          press = undefined;
          const index = store.getState().dragging;
          if (
            point &&
            track &&
            index !== null &&
            getValues()[index] !== valueAt(point, track.rect, track.direction)
          )
            dragTo(point, track.rect, track.direction);
          endDrag();
        },
        pointercancel: cancelPress,
        lostpointercapture: cancelPress,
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
            ? { "inset-block-end": `${start}%`, "block-size": `${end - start}%` }
            : { "inset-inline-start": `${start}%`, "inline-size": `${end - start}%` },
      };
    },
    getThumbProps: (index) => {
      const values = getValues();
      const value = values[index] ?? min();
      const off = disabled();
      // Each thumb's range ends at its neighbours: the other thumbs' values bound it.
      const { low, high } = boundsOf(index, values);
      return {
        attributes: {
          ...semanticPart("slider", "thumb", { orientation: orientation(), disabled: off }),
          id: ids.part(`thumb-${index}`),
          role: "slider",
          tabindex: off ? -1 : 0,
          "aria-valuenow": value,
          "aria-valuemin": low,
          "aria-valuemax": high,
          "aria-valuetext": options.formatValueText?.(value),
          "aria-orientation": orientation(),
          ...thumbName(index, values.length),
          "aria-describedby": live(options.describedBy) || undefined,
          "aria-disabled": off || undefined,
          "data-thumb": index,
        },
        // With no label given, "Slider" is nobody's choice: a field's label takes its place.
        defaultName: !live(options.label) && !live(options.labelledBy),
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
