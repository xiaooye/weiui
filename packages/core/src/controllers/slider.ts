import {
  isPartElement,
  ownParts,
  type PartElement,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { type LocalizedOptions, localized, type SliderStrings, sliderStrings } from "../i18n";
import { createIds } from "../ids";
import { readMotionMode, watchMotionMode } from "../motion-preference";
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
  visibleTimers,
} from "./shared";

/** How a slider is drawn: a track with a thumb for each value, or a thin line. */
export type SliderVariant = "track" | "line";
export type SliderOrientation = "horizontal" | "vertical";
export type SliderDirection = "ltr" | "rtl";

/** Where a segment of a line begins (a chapter of a video), and its name. */
export interface SliderSegment {
  readonly value: number;
  readonly label?: string | undefined;
}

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
  /** The value under the pointer over a line that shows it (`isHintShown`), if any. */
  pointed: number | null;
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
   * Where the fill of a slider with one thumb begins, for a value that goes both ways: more, or
   * less, than usual.
   * @default min
   */
  origin?: Live<number | undefined>;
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
  /**
   * The value is only shown: no pointer moves it, and Tab passes it by. A `line` is then a
   * progress bar to assistive technology.
   * @default false
   */
  readOnly?: Live<boolean>;
  /** @remarks Sets the slider axis and its corresponding keyboard behavior.  @default "horizontal" */
  orientation?: Live<SliderOrientation>;
  /**
   * `track`: a track with a thumb for each value. `line`: a thin line, always horizontal, that
   * takes only its own height in the layout (where a song is, a volume). It is pressed and dragged
   * in the room around it; an arrow key moves it by 5, or by a tenth of its length where that is
   * less, and a Page key by a tenth.
   * @default "track"
   */
  variant?: Live<SliderVariant>;
  /** On a line, how far what it plays has arrived: drawn between the line and its value. */
  buffered?: Live<number | undefined>;
  /**
   * Where the segments of a line begin, in any order: it is cut there. The name of the segment
   * under the pointer shows above the line, and a screen reader hears it after the value.
   */
  marks?: Live<readonly SliderSegment[] | undefined>;
  /**
   * How much the value of a line grows each second by itself, so that a player says where it is
   * only as it starts, stops or jumps. While it is given (`0`: it stands still), the line goes on
   * from `value`, or from where a person puts it, and is back at `value` when that, `min` or `max`
   * changes: with a new length, give the place anew. Where it has come to is not reported. For a
   * line of one number.
   */
  rate?: Live<number | undefined>;
  /** What goes along the line, for a line with a `rate`: something else begins at `value`, though that and its length are what they were. */
  trackKey?: Live<string | number | undefined>;
  /**
   * Whether a line shows something for the value under the pointer (`isHintShown`). It shows the
   * name of a segment without this.
   * @default false
   */
  showHint?: Live<boolean>;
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
  /** The words for the value under the pointer over a line. @default `formatValueText`'s */
  formatHint?: (value: number) => string | undefined;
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
  /** A value as the hint over a line says it. */
  formatHint(value: number): string;
  /** Whether a thumb is under the pointer, holds focus, or is being dragged. */
  isThumbActive(index: number): boolean;
  /**
   * Whether a line shows what is under the pointer: while the pointer is over it or drags it, and
   * `showHint` or the name of the segment there asks for it.
   */
  isHintShown(): boolean;
  /** The value under a line's pointer, or the one it drags. */
  getHintValue(): number;
  /** The name of the segment of a line (`marks`) `value` is in. */
  getSegmentLabel(value: number): string | undefined;
  /**
   * What a line with a `rate` goes by: its owner's value, its rate and its bounds. The same list
   * until one of them changes; nothing for any other slider.
   */
  getPace(): readonly unknown[] | undefined;
  /**
   * On the page, sets a line going at its pace: `line` is its root element. Called once it is
   * there and each time `getPace()` gives another list. Its fill and its handle move by themselves,
   * without a render; under reduced motion, once a second.
   */
  glide(line: unknown): void;
  /** Ends what `glide` set going: the line leaves the page. */
  halt(): void;
  getRootProps(): WeiDOMProps;
  getTrackProps(): WeiDOMProps;
  /** The line itself, in the track: it holds its fill and what has arrived, and is cut at `marks`. */
  getLineProps(): WeiDOMProps;
  getBufferedProps(): WeiDOMProps;
  getRangeProps(): WeiDOMProps;
  getThumbProps(index: number): WeiDOMProps;
  /** The dot of a line's thumb, beside it in the track: the thumb is the whole room around the line. */
  getHandleProps(index: number): WeiDOMProps;
  getTooltipProps(): WeiDOMProps;
  getHintProps(): WeiDOMProps;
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

/** What a line with a `rate` goes by. */
type Pace = readonly [
  owner: number | undefined,
  rate: number,
  min: number,
  max: number,
  key: string | number | undefined,
];

/** How far an arrow key moves a line, where its length and its step allow. */
const LINE_ARROW = 5;
/** How often a line that goes by itself says where it is to assistive technology, in milliseconds. */
const PLACE_EVERY = 10_000;

const clock = () => performance.now();

/** Moves a part along, where the browser can. */
const animate = (
  part: PartElement,
  frames: PropertyIndexedKeyframes,
  timing: KeyframeAnimationOptions,
) => (part as unknown as Partial<Animatable>).animate?.(frames, timing);

export function createSliderController<Value extends SliderValue = SliderValue>(
  options: SliderOptions<Value>,
): SliderController<Value> {
  const ids = createIds("slider", options.id);
  const text = localized(sliderStrings, options);
  const min = () => live(options.min ?? 0);
  const max = () => live(options.max ?? 100);
  const step = () => live(options.step ?? 1);
  const disabled = () => live(options.disabled ?? false);
  const readOnly = () => live(options.readOnly ?? false);
  /** No pointer and no key moves it. */
  const fixed = () => disabled() || readOnly();
  const isLine = () => live(options.variant ?? "track") === "line";
  const orientation = () => (isLine() ? "horizontal" : live(options.orientation ?? "horizontal"));
  const marks = () => live(options.marks) ?? [];
  const store = createStore<SliderState>({
    values: listOf(options.defaultValue ?? min()),
    dragging: null,
    hovered: null,
    pointed: null,
  });
  /** A single slider: the owner's value, else the first one, is a number (or was not given). */
  const isSingle = () => typeof (options.value?.() ?? options.defaultValue ?? 0) === "number";
  /** The values a drag began with; and the last ones reported. */
  let origin: readonly number[] | undefined;
  let reported: readonly number[] | undefined;
  /** Whether a dragged thumb shows its own value, which its owner hears of at the end. */
  const previewing = () =>
    options.onValueCommit !== undefined && store.getState().dragging !== null;
  /** What its owner holds: the number itself where that is a list of one, as an attribute gives it. */
  const owned = () => {
    const owner = options.value?.() as SliderValue | undefined;
    return typeof owner === "object" && owner.length === 1 ? owner[0] : owner;
  };
  /** Whether it is a line that keeps its own place between the values its owner gives. */
  const runs = () => {
    if (!isLine() || live(options.rate) === undefined) return false;
    return typeof (owned() ?? store.getState().values[0] ?? 0) === "number";
  };
  /** The owner's value such a line has moved on from: its own shows until the owner gives another. */
  let superseded: number | undefined;
  // The owner's single number, as the list of one the thumbs read: the same list while it holds.
  let wrapped: { readonly from: number; readonly values: readonly number[] } | undefined;
  const getValues = (): readonly number[] => {
    const owner = owned();
    if (owner === undefined || previewing() || (owner === superseded && runs()))
      return store.getState().values;
    if (typeof owner !== "number") return owner;
    if (wrapped?.from !== owner) wrapped = { from: owner, values: [owner] };
    return wrapped.values;
  };
  /** `values` in the slider's shape. */
  const shaped = (values: readonly number[]) =>
    (isSingle() ? (values[0] ?? min()) : values) as Value;

  const update = (patch: Partial<SliderState>) => updateStore(store, patch);

  /** Where a line that goes by itself was, when, and how fast it went on: where it is follows. */
  let ran: { readonly value: number; readonly at: number; readonly rate: number } | undefined;
  const reached = () =>
    ran === undefined
      ? (getValues()[0] ?? min())
      : clamp(ran.value + (ran.rate * (clock() - ran.at)) / 1000, min(), max());

  /** Shows `value` in place of the owner's: closely enough, with no more digits than are seen. */
  const hold = (value: number) => {
    const shown = clamp(roundTo(value, decimals(step()) + 1), min(), max());
    if (shown === getValues()[0]) return;
    superseded = owned() as number | undefined;
    update({ values: [shown] });
  };
  /** Takes down where a line has come to: what a key, a press or a screen reader goes by. */
  const takeDown = () => {
    if (ran?.rate && store.getState().dragging === null) hold(reached());
  };

  /**
   * Reports the values asked for; keeps them, and `patch`, unless the owner holds the values and
   * follows each move.
   */
  const commit = (values: readonly number[], patch: Partial<SliderState> = {}) => {
    reported = values;
    const owner = owned();
    const own = runs();
    if (own) superseded = owner as number | undefined;
    const keeps = owner === undefined || options.onValueCommit !== undefined || own;
    update(keeps ? { ...patch, values } : patch);
    options.onValueChange?.(shaped(values));
  };
  /** Reports the values a move ended on, when they are not the ones it began with. */
  const settle = (values: readonly number[], from: readonly number[] | undefined) => {
    if (from === undefined || sameNumbers(values, from)) return;
    if (ran !== undefined) ran = { ...ran, value: values[0] ?? min(), at: clock() };
    options.onValueCommit?.(shaped(values));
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
    takeDown();
    const before = getValues();
    if (index < 0 || index >= before.length) return -1;
    const next = place(index, value);
    commit(next);
    settle(next, before);
    resume();
    return index;
  };

  const percent = (value: number) => {
    const low = min();
    const span = max() - low;
    return span > 0 ? ((value - low) / span) * 100 : 0;
  };

  /*
   * A line is drawn by `translate` and `scale` alone, in shares of its own length (`cqi`: the
   * track is their container), so that it moves without a layout. `--wui-slider-way` is -1 where
   * it runs right to left, and `--wui-slider-dot` the size of its handle, which stays inside it.
   */
  const share = (value: number) => roundTo(clamp(percent(value), 0, 100) / 100, 5);
  const stretch = (from: number, to: number) => ({
    translate: `calc(var(--wui-slider-way, 1) * ${share(from)} * 100cqi)`,
    scale: `${roundTo(share(to) - share(from), 5)} 1`,
  });
  const handleAt = (value: number) =>
    `calc(var(--wui-slider-way, 1) * ${share(value)} * (100cqi - var(--wui-slider-dot, 0px)))`;

  /** Sets a line going on the page, from where it is to its end; what it gives back stops it. */
  const setOff = (root: PartElement, rate: number) => {
    const element = root as unknown as Element;
    let moves: (Animation | undefined)[] = [];
    const clear = () => {
      for (const move of moves) move?.cancel();
      moves = [];
    };
    const go = () => {
      clear();
      const from = reached();
      const to = rate > 0 ? max() : min();
      const duration = ((to - from) / rate) * 1000;
      if (!(duration > 0 && duration < Number.POSITIVE_INFINITY)) return;
      const timing: KeyframeAnimationOptions = {
        duration,
        easing:
          readMotionMode(element) === "full" ? "linear" : `steps(${Math.ceil(duration / 1000)})`,
        fill: "forwards",
      };
      const scale = [stretch(min(), from).scale, stretch(min(), to).scale];
      const translate = [handleAt(from), handleAt(to)];
      moves = [
        ...ownParts(root, "slider", "range").map((part) => animate(part, { scale }, timing)),
        ...ownParts(root, "slider", "handle").map((part) => animate(part, { translate }, timing)),
      ];
    };
    go();
    const unwatch = watchMotionMode(element, go);
    let cancel = () => {};
    const look = () => {
      // Under focus it keeps the value it was last heard with: a change would be read out loud.
      cancel = visibleTimers(() => {
        if (store.getState().hovered === null) takeDown();
        look();
      }, PLACE_EVERY);
    };
    look();
    return () => {
      clear();
      unwatch();
      cancel();
    };
  };

  /** The line on the page, the pace it was last told to go at, and what stops it. */
  let line: PartElement | undefined;
  let went: Pace | undefined;
  let stop: (() => void) | undefined;
  const standStill = () => {
    stop?.();
    stop = undefined;
  };
  /** Goes on from where it is now, while nobody holds it. */
  const resume = () => {
    if (line === undefined) return;
    standStill();
    takeDown();
    if (ran?.rate && store.getState().dragging === null) stop = setOff(line, ran.rate);
  };

  let pace: Pace | undefined;
  const getPace = () => {
    if (!runs()) {
      pace = undefined;
      return pace;
    }
    const next: Pace = [
      owned() as number | undefined,
      live(options.rate) ?? 0,
      min(),
      max(),
      live(options.trackKey),
    ];
    if (next.some((entry, at) => !Object.is(entry, pace?.[at]))) pace = next;
    return pace;
  };

  const glide = (element: unknown) => {
    const next = getPace();
    const root = next !== undefined && isPartElement(element) ? element : undefined;
    if (root === line && next === went) return;
    standStill();
    const before = went;
    went = next;
    line = root;
    if (next === undefined) {
      ran = undefined;
      superseded = undefined;
      return;
    }
    const [owner, rate, low, high, key] = next;
    const held = store.getState().dragging !== null;
    if (
      before &&
      before[0] === owner &&
      before[2] === low &&
      before[3] === high &&
      before[4] === key
    ) {
      // Only its rate is new: it goes on from where it is. Started again at its end, it begins
      // where its owner put it (a song played once more).
      const from = reached();
      const again = ran?.rate === 0 && rate !== 0 && from === (rate > 0 ? high : low);
      ran = { value: again ? (owner ?? low) : from, at: clock(), rate };
      if (!held) hold(ran.value);
    } else {
      const shown = getValues()[0];
      superseded = undefined;
      ran = { value: owner ?? shown ?? low, at: clock(), rate };
      // Another song that begins where the last one did: the last one's place still shows.
      if (!held && shown !== ran.value) update({ values: [ran.value] });
    }
    resume();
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
    if (fixed()) return;
    takeDown();
    const values = getValues();
    if (values.length === 0) return;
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
    standStill();
  };

  const dragTo = (point: SliderPoint, track: SliderRect, direction?: SliderDirection) => {
    const index = store.getState().dragging;
    if (index === null || fixed()) return;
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
    resume();
  };

  let press: { id: unknown; start: Point; moved: boolean; values: readonly number[] } | undefined;
  const cancelPress = (event: WeiUIEvent) => {
    if (!press || press.id !== (event as WeiUIEvent & PointerButtons).pointerId) return;
    const original = press.values;
    press = undefined;
    origin = undefined;
    if (store.getState().dragging !== null) commit(original, { dragging: null });
    resume();
  };

  /** How many steps an arrow and a Page key go: a line's by its length, never less than one. */
  const strides = () => {
    if (!isLine()) return { arrow: 1, page: 10 };
    const tenth = (max() - min()) / 10;
    const steps = (far: number) => (step() > 0 ? Math.max(1, Math.round(far / step())) : 1);
    return { arrow: steps(Math.min(LINE_ARROW, tenth)), page: steps(tenth) };
  };

  /** The value a key asks of a thumb now at `current`, or nothing for a key that is not ours. */
  const keyTarget = (event: WeiUIEvent, current: number): number | undefined => {
    const size = step();
    const { arrow, page } = strides();
    const mirrored =
      orientation() === "horizontal" && options.direction?.(event.currentTarget) === "rtl";
    const by = (steps: number) =>
      roundTo(current + steps * size, Math.max(decimals(current), decimals(size)));
    switch (event.key) {
      case "ArrowUp":
        return by(arrow);
      case "ArrowDown":
        return by(-arrow);
      case "ArrowRight":
        return by(mirrored ? -arrow : arrow);
      case "ArrowLeft":
        return by(mirrored ? arrow : -arrow);
      case "PageUp":
        return by(page);
      case "PageDown":
        return by(-page);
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

  /** The box a press counts in: the slider's own, or a line's length by its thumb's height. */
  const pressBox = (root: unknown, track: Rect): Rect => {
    if (!isLine()) return options.measure?.(root) ?? track;
    const [thumb] = isPartElement(root) ? ownParts(root, "slider", "thumb") : [];
    const room = thumb && options.measure?.(thumb);
    return room ? { ...track, top: room.top, height: room.height } : track;
  };
  const insideRoot = (event: WeiUIEvent, point: Point, track: Rect) => {
    const box = pressBox(event.currentTarget, track);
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

  /** The segment of a line a value is in: the last to begin, up to it. */
  const segmentAt = (value: number) =>
    marks().reduce<SliderSegment | undefined>(
      (last, mark) =>
        mark.value <= value && (last === undefined || mark.value >= last.value) ? mark : last,
      undefined,
    );
  /** Whether a line has something to show under the pointer, which it follows for that alone. */
  const hinted = () =>
    isLine() && !fixed() && (live(options.showHint ?? false) || marks().some((mark) => mark.label));
  /** The value a drag has come to, else the one the pointer is over, if any. */
  const pointedValue = () => {
    const { dragging, pointed } = store.getState();
    return dragging === null ? pointed : (getValues()[dragging] ?? null);
  };
  const hintValue = () => pointedValue() ?? min();
  const pointAt = (event: WeiUIEvent) => {
    if (!hinted()) return;
    const point = pointOf(event);
    const track = point && measureTrack(event);
    if (point && track) update({ pointed: valueAt(point, track.rect, track.direction) });
  };

  /** A value in words, for assistive technology: on a line, its segment's name after it. */
  const valueText = (value: number) => {
    const words = options.formatValueText?.(value);
    const name = isLine() ? segmentAt(value)?.label : undefined;
    return name ? text.strings().segment(words ?? String(value), name) : words;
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

  /** The stretch of a line a thumb answers for: all of it, or up to halfway to its neighbour. */
  const reach = (index: number, values: readonly number[]) => {
    const halfway = (a: number, b: number) => percent(((values[a] ?? 0) + (values[b] ?? 0)) / 2);
    return {
      "inset-inline-start": `${index > 0 ? halfway(index - 1, index) : 0}%`,
      "inset-inline-end": `${index < values.length - 1 ? 100 - halfway(index, index + 1) : 0}%`,
    };
  };

  /** The mask of a line cut 2 pixels wide where each segment begins, and less where they crowd. */
  const cuts = () => {
    const places = [...new Set(marks().map((mark) => percent(mark.value)))]
      .filter((place) => place > 0 && place < 100)
      .sort((a, b) => a - b);
    if (places.length === 0) return undefined;
    const stops = places.map((place, at) => {
      const room = Math.min(place - (places[at - 1] ?? 0), (places[at + 1] ?? 100) - place);
      const middle = `${roundTo(place, 3)}%`;
      const half = `min(1px, ${roundTo(room / 5, 4)}%)`;
      // A stop at 0 follows the one before it at once.
      return `#000 calc(${middle} - ${half}), #0000 0 calc(${middle} + ${half}), #000 0`;
    });
    return `linear-gradient(calc(var(--wui-slider-way, 1) * 90deg), ${stops.join(", ")})`;
  };

  return {
    ...baseController(store),
    getValues,
    getValue: () => shaped(getValues()),
    isSingle,
    syncValue: (value) => {
      update({ values: listOf(value) });
      if (ran !== undefined) ran = { ...ran, value: getValues()[0] ?? min(), at: clock() };
      resume();
    },
    setThumbValue,
    valueAt,
    startDrag,
    dragTo,
    endDrag,
    percent,
    formatHint: (value) =>
      options.formatHint?.(value) ?? options.formatValueText?.(value) ?? String(value),
    formatValue: (value) => options.formatValueText?.(value) ?? String(value),
    isThumbActive: (index) => {
      const { hovered, dragging } = store.getState();
      return hovered === index || dragging === index;
    },
    isHintShown: () => {
      const value = pointedValue();
      if (value === null || !hinted()) return false;
      return live(options.showHint ?? false) || !!segmentAt(value)?.label;
    },
    getHintValue: hintValue,
    getSegmentLabel: (value) => segmentAt(value)?.label,
    getPace,
    glide,
    halt: () => {
      standStill();
      line = undefined;
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("slider", "root", { orientation: orientation() }),
        id: ids.root,
        // "true", not semanticPart's empty value: the attribute's value is part of the contract.
        "data-disabled": disabled() ? "" : undefined,
        "data-readonly": readOnly() ? "" : undefined,
        "data-dragging": isLine() && store.getState().dragging !== null ? "" : undefined,
      },
      listeners: {
        pointerdown: (event) => {
          const { button, pointerId } = event as WeiUIEvent & PointerButtons;
          if (fixed() || press || (button !== undefined && button !== 0)) return;
          const point = pointOf(event);
          const track = measureTrack(event);
          if (point === undefined || track === undefined) return;
          takeDown();
          press = { id: pointerId, start: point, moved: false, values: [...getValues()] };
          // Preview immediately. A canceled press also reports the original values to controlled owners.
          startDrag(point, track.rect, track.direction);
          capturePointer(event);
        },
        pointermove: (event) => {
          const { buttons, pointerId } = event as WeiUIEvent & PointerButtons;
          if (!press) return pointAt(event);
          if (press.id !== pointerId) return;
          if (fixed()) return cancelPress(event);
          if (buttons === 0) return;
          const point = pointOf(event);
          const track = measureTrack(event);
          if (!point || !track) return;
          if (!press.moved) {
            const along =
              orientation() === "vertical" ? point.y - press.start.y : point.x - press.start.x;
            if (Math.abs(along) < DRAG_START_DISTANCE) return;
            // The room around a line is low: a quick drag along it is out of it at once.
            if (!isLine() && !insideRoot(event, point, track.rect)) return;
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
            fixed() ||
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
          // A mouse is still over the line; a finger leaves it next.
          pointAt(event);
        },
        pointerleave: () => update({ pointed: null }),
        pointercancel: cancelPress,
        lostpointercapture: cancelPress,
      },
    }),
    getTrackProps: () => {
      const part = semanticPart("slider", "track", { orientation: orientation() });
      if (!isLine()) return { attributes: part };
      const style = { "container-type": "inline-size" };
      if (!readOnly()) return { attributes: part, style };
      // Nothing to operate: no slider, but how far it is.
      const values = getValues();
      const value = values[values.length - 1] ?? min();
      return {
        attributes: {
          ...part,
          role: "progressbar",
          "aria-valuenow": value,
          "aria-valuemin": min(),
          "aria-valuemax": max(),
          "aria-valuetext": valueText(value),
          ...thumbName(0, 1),
          "aria-describedby": live(options.describedBy) || undefined,
        },
        defaultName: !live(options.label) && !live(options.labelledBy),
        style,
      };
    },
    getLineProps: () => ({
      attributes: semanticPart("slider", "line"),
      style: { "mask-image": cuts() },
    }),
    getBufferedProps: () => ({
      attributes: semanticPart("slider", "buffered"),
      style: { scale: stretch(min(), live(options.buffered) ?? min()).scale },
    }),
    getRangeProps: () => {
      const values = getValues();
      const first = values[0] ?? min();
      const last = values[values.length - 1] ?? first;
      // One thumb fills from the start, or to either side of `origin`; several between the outermost.
      const from = values.length > 1 ? first : clamp(live(options.origin) ?? min(), min(), max());
      const attributes = semanticPart("slider", "range", { orientation: orientation() });
      const low = Math.min(from, last);
      const high = Math.max(from, last);
      if (isLine()) return { attributes, style: stretch(low, high) };
      const start = percent(low);
      const end = percent(high);
      return {
        attributes,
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
          tabindex: fixed() ? -1 : 0,
          "aria-valuenow": value,
          "aria-valuemin": low,
          "aria-valuemax": high,
          "aria-valuetext": valueText(value),
          "aria-orientation": orientation(),
          ...thumbName(index, values.length),
          "aria-describedby": live(options.describedBy) || undefined,
          "aria-disabled": off || undefined,
          "aria-readonly": readOnly() || undefined,
          "data-thumb": index,
        },
        // With no label given, "Slider" is nobody's choice: a field's label takes its place.
        defaultName: !live(options.label) && !live(options.labelledBy),
        listeners: {
          keydown: (event) => {
            takeDown();
            const current = getValues()[index];
            if (fixed() || current === undefined) return;
            const target = keyTarget(event, current);
            if (target === undefined) return;
            prevent(event);
            setThumbValue(index, target);
          },
          // A line's thumb is all of it: a pointer over it is on no value in particular.
          pointerenter: () => {
            if (!isLine()) hover(index);
          },
          pointerleave: () => {
            if (!isLine()) leave(index);
          },
          focus: () => {
            takeDown();
            hover(index);
          },
          blur: () => leave(index),
        },
        style: isLine() ? reach(index, values) : at(value),
      };
    },
    getHandleProps: (index) => ({
      attributes: semanticPart("slider", "handle"),
      style: { translate: handleAt(getValues()[index] ?? min()) },
    }),
    getTooltipProps: () => ({
      attributes: { ...semanticPart("slider", "tooltip"), role: "tooltip", "aria-hidden": true },
    }),
    getHintProps: () => {
      // Over the pointer, and inside the line at either end of it.
      const along = `clamp(0px, ${share(hintValue())} * 100cqi - 50%, 100cqi - 100%)`;
      return {
        attributes: { ...semanticPart("slider", "hint"), "aria-hidden": true },
        style: { translate: `calc(var(--wui-slider-way, 1) * ${along})` },
      };
    },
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
