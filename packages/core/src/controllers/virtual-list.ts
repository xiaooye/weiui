/*
 * A long list of which only the rows near the view are on the page, in one lane or in several. It
 * lives in a ScrollArea, which tells it what is in view and how tall its rows turned out; the
 * arithmetic is in `virtual-rows.ts`. What the reader looks at stays where it is, whatever becomes
 * taller above it.
 *
 * A render reads what is to be on the page (`getItems`); once other rows are there, or the same
 * ones elsewhere (`getRevision`), `rendered` takes that as the state of the page, and does what has
 * to happen before the browser paints it.
 */
import { describeDiagnostic, warnOnce } from "../diagnostics";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { focusableElements } from "../focusable";
import { targetIn } from "../press";
import { createStore } from "../store";
import {
  evenSize,
  fitLanes,
  headingOver,
  holdRows,
  type LaneRule,
  laneWidthOf,
  NO_ROWS,
  placeRows,
  type RowKey,
  type RowMove,
  type RowsLayout,
  type RowsStand,
  revealFrom,
  rowAt,
  rowBeside,
  rowsIn,
  settleRows,
} from "../virtual-rows";
import { reportLanes } from "./app-shell-around";
import type { ScrollAreaController, ScrollPlace, ScrollRows } from "./scroll-area";
import {
  baseController,
  type Controller,
  isComposingKey,
  isShortcut,
  type Live,
  live,
  prevent,
  round,
  sameNumbers,
} from "./shared";

/** A row that is on the page. */
export interface VirtualItem {
  key: RowKey;
  /** Its place in the list, from 0. */
  index: number;
  /** How far down the list it stands, in pixels. */
  top: number;
  /** The lane it stands in, from the start of the line. */
  lane: number;
  /** Of a heading: how far it goes along with the rows under it, in pixels. */
  span?: number;
  /** Whether it takes all lanes. */
  wide?: boolean;
}

export interface VirtualListState {
  /** Another number each time other rows have to be on the page, or the same ones elsewhere. */
  revision: number;
}

export interface VirtualListOptions {
  /** How many rows there are. */
  count: Live<number>;
  /**
   * What tells the row at an index from every other, wherever it stands: its ID. Rows that come in
   * before the others are then known as new. @default its index
   */
  getKey?: (index: number) => RowKey;
  /**
   * How tall a row is, in pixels, until it has been on the page: a guess for all, or a function of
   * its index and the width of its lane. The nearer, the steadier the scroll bar. @default 48
   */
  estimateSize?: number | ((index: number, laneWidth: number) => number);
  /** How many lanes the rows stand in. Without it, as many as `minLaneWidth` lets in, or one. */
  lanes?: Live<number | undefined>;
  /** The least a lane is wide, in pixels: there are as many as fit. */
  minLaneWidth?: Live<number | undefined>;
  /** The most lanes `minLaneWidth` makes. */
  maxLanes?: Live<number | undefined>;
  /** The room between two lanes, in pixels. @default 0 */
  gap?: Live<number>;
  /** The room between two rows, in pixels. @default `gap` */
  rowGap?: Live<number | undefined>;
  /**
   * Whether the row at an index is a heading: it takes all lanes, the rows after it start level, and
   * it stays at the top of the view for as long as they show.
   */
  isHeading?: (index: number) => boolean;
  /**
   * Whether the row at an index takes all lanes, a large first card in a wall: the rows after it
   * start level. Unlike a heading it goes with the others.
   */
  isWide?: (index: number) => boolean;
  /** How many screens of rows are on the page above the view, and below it. @default 1 */
  overscan?: Live<number>;
  /** What the rows are, for a screen reader. */
  label?: Live<string | undefined>;
  /** The ScrollArea it is in. */
  area?: Live<ScrollAreaController | undefined>;
  /**
   * Reads the writing direction an element is laid out in, which the arrow keys follow from lane to
   * lane. @default left to right
   */
  direction?: (element: unknown) => "ltr" | "rtl";
  /**
   * Called as the rows on the page come within a few of the last: time to load more. Once for each
   * `count`.
   */
  onReachEnd?: () => void;
}

/** How a row is brought into view. */
export interface ScrollToRowOptions {
  /**
   * `nearest`: by the least scrolling that shows it. `start`: to the top. `center`: to the middle.
   * @default "nearest"
   */
  align?: "nearest" | "start" | "center";
  /** Whether what the row holds takes the focus. @default false */
  focus?: boolean;
}

export interface VirtualListController extends Controller<VirtualListState> {
  /** For a runtime to call with its element, once that is on the page. Gives back the way to stop. */
  observe(list: unknown): () => void;
  /** The state's `revision`, or a newer one: that of what the options ask for as they are now. */
  getRevision(): number;
  /** For a runtime to call once the rows of another revision are on the page, before the paint. */
  rendered(): void;
  /** Brings the row with this key into view, by the least scrolling that shows it or to the top. */
  scrollToKey(key: RowKey, options?: ScrollToRowOptions): void;
  /** The rows to render, in the order of the list, each under its key. */
  getItems(): readonly VirtualItem[];
  getRootProps(): WeiDOMProps;
  /** What a row stands in. */
  getItemProps(item: VirtualItem): WeiDOMProps;
  /** The row itself, inside that: its height is the row's. */
  getRowProps(): WeiDOMProps;
}

const COMPONENT = "virtual-list";
/** What a row is taken for until it has been on the page, in pixels. */
const ROW_HEIGHT = 48;
/** The view the first render is made for, on a server or before the page has told of its own. */
const VIEW_HEIGHT = 900;
const LANE_WIDTH = 360;
/** Differences below this, in pixels, are the browser's rounding. */
const SAME = 0.1;
/** A key pressed in one of these moves a caret, or a value. */
const FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

const MOVES: Readonly<Partial<Record<string, RowMove>>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  PageUp: "pageUp",
  PageDown: "pageDown",
  Home: "first",
  End: "last",
};

/** What the consumer gave, read at once; the same object for as long as it says the same. */
interface Given extends LaneRule {
  readonly keys: readonly RowKey[];
  /** The index of each key. */
  readonly places: ReadonlyMap<RowKey, number>;
  readonly headings: readonly boolean[];
  readonly wides: readonly boolean[];
  readonly gap: number;
  readonly rowGap: number;
  readonly overscan: number;
}

/** Which rows are on the page, and where all of them stand. */
interface Stand {
  readonly revision: number;
  readonly given: Given;
  readonly layout: RowsLayout;
  /** What it was made of beside `given`: the sizes known, and the width of a lane. */
  readonly known: number;
  readonly laneWidth: number;
  /** The rows on the page, by their indices, and the part of the list they fill. */
  readonly rows: readonly number[];
  readonly items: readonly VirtualItem[];
  readonly from: number;
  readonly to: number;
  /** How far the view moves as these rows come on the page, so that none of them seems to. */
  readonly by: number;
  /** Whether it is another list than the one before. */
  readonly another: boolean;
  /** How its rows stood when their reader left them, as long as they are being put back there. */
  readonly left?: RowsStand;
}

/** `after`, or `before` where they hold the same. */
const same = <Value>(before: readonly Value[], after: readonly Value[]) =>
  before.length === after.length && before.every((value, at) => value === after[at])
    ? before
    : after;

/**
 * Whether `keys` are those of `before` with rows come or gone, and not another list: most of the
 * rows on the page are in it still, in the same order.
 */
function goesOn(before: Stand, { keys, places }: Given): boolean {
  if (before.given.keys === keys || before.rows.length === 0) return true;
  let last = -1;
  let left = 0;
  for (const index of before.rows) {
    const place = places.get(before.given.keys[index] ?? "");
    if (place === undefined) continue;
    if (place < last) return false;
    last = place;
    left += 1;
  }
  return left * 2 >= before.rows.length;
}

function itemAt({ keys, headings, wides }: Given, layout: RowsLayout, index: number): VirtualItem {
  const wide = wides[index] === true && !headings[index];
  const section = headings[index]
    ? layout.sections.find(({ heading }) => heading === index)
    : undefined;
  return {
    key: keys[index] ?? index,
    index,
    top: layout.tops[index] ?? 0,
    lane: layout.lanes[index] ?? 0,
    span: section && section.bottom - section.top,
    ...(wide && { wide }),
  };
}

/** How many rows may be left after those on the page as `onReachEnd` is called. */
const NEAR_END = 4;

export function createVirtualListController(options: VirtualListOptions): VirtualListController {
  const store = createStore<VirtualListState>({ revision: 0 });
  const area = () => live(options.area);

  let list: HTMLElement | undefined;
  /** Where the list begins in what its area scrolls, and how wide it is, once the page has told. */
  let box: { top: number; width: number } | undefined;
  /** How tall each row that has been on the page was, and the lane it stood in. */
  let sizes = new Map<RowKey, number>();
  let lanes = new Map<RowKey, number>();
  /** What is watched for its size: each row on the page, and its key. */
  let watched = new Map<Element, RowKey>();
  /** What the shell around was told of the lanes. */
  let told = "";
  /** The row that holds the focus: it stays on the page, with its neighbours for the Tab key. */
  let focused: RowKey | undefined;
  /** The row the reader is taken to, until it is in view and its size is known. */
  let wanted: { key: RowKey; focus: boolean; align?: ScrollToRowOptions["align"] } | undefined;

  let shown: Stand = {
    revision: 0,
    given: { keys: [], places: new Map(), headings: [], wides: [], gap: 0, rowGap: 0, overscan: 1 },
    layout: NO_ROWS,
    known: 0,
    laneWidth: 0,
    rows: [],
    items: [],
    from: 0,
    to: 0,
    by: 0,
    another: false,
  };
  /** What the next render puts on the page, and whether the page has news it does not know of. */
  let next = shown;
  let stale = true;
  /** Counts the times `sizes` learnt something. */
  let known = 0;

  const read = (): Given => {
    const before = next.given;
    const count = Math.max(0, Math.floor(live(options.count) || 0));
    const { getKey, isHeading, isWide } = options;
    const indices = Array.from({ length: count }, (_, index) => index);
    const keys = same(before.keys, getKey ? indices.map((index) => getKey(index)) : indices);
    const gap = live(options.gap) ?? 0;
    const given: Given = {
      keys,
      places:
        keys === before.keys ? before.places : new Map(keys.map((key, index) => [key, index])),
      headings: same(before.headings, isHeading ? indices.map((index) => isHeading(index)) : []),
      wides: same(before.wides, isWide ? indices.map((index) => isWide(index)) : []),
      gap,
      rowGap: live(options.rowGap) ?? gap,
      overscan: Math.max(0, live(options.overscan) ?? 1),
      lanes: live(options.lanes),
      minLaneWidth: live(options.minLaneWidth),
      maxLanes: live(options.maxLanes),
    };
    const fields = Object.keys(given) as (keyof Given)[];
    return fields.every((field) => given[field] === before[field]) ? before : given;
  };

  /** How the rows stood when their reader left: of a list that is the same still, as wide. */
  const leftAt = ({ places }: Given, laneCount: number): RowsStand | undefined => {
    const left = area()?.getStand(standing);
    if (left?.width !== box?.width || left?.layout.laneCount !== laneCount) return undefined;
    const keys = [...left.lanes.keys()];
    return keys.filter((key) => places.has(key)).length * 2 < keys.length ? undefined : left;
  };
  /**
   * Where the rows stand, from what is known of their sizes now. `stay`: each in the lane it has;
   * `left`: as they stood then.
   */
  const place = (
    given: Given,
    laneCount: number,
    laneWidth: number,
    stay: boolean,
    left?: RowsStand,
    afresh?: boolean,
  ) => {
    const { layout, given: before } = shown;
    const { keys, headings, wides, rowGap } = given;
    if (
      stay &&
      !afresh &&
      shown.known === known &&
      shown.laneWidth === laneWidth &&
      before.keys === keys &&
      before.headings === headings &&
      before.wides === wides &&
      before.rowGap === rowGap
    )
      return layout;
    const estimate = options.estimateSize ?? ROW_HEIGHT;
    const isHeading = (index: number) => headings[index] === true;
    const isWide = (index: number) => wides[index] === true;
    const alone = (index: number) => isHeading(index) || isWide(index);
    const all = laneWidth * laneCount + given.gap * (laneCount - 1);
    const sizeKnown = (index: number) =>
      sizes.get(keys[index] ?? "") ?? left?.sizes.get(keys[index] ?? "");
    const even = laneCount > 1 ? evenSize(keys.length, sizeKnown, alone) : undefined;
    return placeRows({
      keys,
      laneCount,
      rowGap,
      sizeOf: (index) =>
        sizeKnown(index) ??
        (alone(index) ? undefined : even) ??
        ((typeof estimate === "function"
          ? estimate(index, isWide(index) ? all : laneWidth)
          : estimate) ||
          ROW_HEIGHT),
      laneOf: (index) =>
        even === undefined
          ? (left?.lanes.get(keys[index] ?? "") ??
            (stay ? lanes.get(keys[index] ?? "") : undefined))
          : undefined,
      isHeading,
      isWide,
    });
  };

  /** What has to show for a row to stand where it is wanted: taller than the view, it is its top. */
  const aligned = (top: number, tall: number, height: number) => {
    if (wanted?.align === "start") return { top, size: Math.max(tall, height + 1) };
    if (wanted?.align !== "center" || tall >= height) return { top, size: tall };
    return { top: Math.max(0, top - (height - tall) / 2), size: height + 1 };
  };
  /**
   * Whether the lanes are to start level again: they were moved apart to hold the rows in view, and
   * the top of the list is near.
   */
  const levels = (layout: RowsLayout, at: number, size: number, overscan: number) =>
    layout.uneven === true && layout.sections.length === 1 && at < size * Math.min(1, overscan);
  /** What has to be in view for the row `index` to be seen: a heading that stays covers the rest. */
  const viewOf = (layout: RowsLayout, index: number) => {
    const heading = headingOver(layout, index);
    const covered = heading === undefined ? 0 : (layout.sizes[heading] ?? 0);
    const top = (layout.tops[index] ?? 0) - covered;
    return { top, size: (layout.sizes[index] ?? 0) + covered };
  };

  const make = (given: Given): Stand => {
    const { keys, places, overscan, gap } = given;
    const laneCount = fitLanes(box?.width ?? 0, given);
    const laneWidth = box ? laneWidthOf(box.width, laneCount, gap) : LANE_WIDTH;
    const another = !goesOn(shown, given);
    const stay = !another && laneCount === shown.layout.laneCount;
    const view = area()?.getView();
    const { before = 0, after = 0 } = view ?? {};
    const size = view?.size || VIEW_HEIGHT;
    const reach = overscan * size;
    const left = leftAt(given, laneCount);
    const rests = (view?.top ?? 0) - (box?.top ?? 0);
    const afresh = levels(shown.layout, rests, size, overscan);
    let fresh = place(given, laneCount, laneWidth, stay, left, afresh);
    if (left) fresh = settleRows(holdRows(left.layout, fresh, left.at, reach));
    /** Where a view that shows a place begins in the list, if the place is in it. */
    const topFor = (place: ScrollPlace | undefined) => {
      const index = place && places.get(place.key);
      if (place === undefined || index === undefined) return undefined;
      return (fresh.tops[index] ?? 0) - place.offset - before;
    };
    const target = area()?.getTarget();
    const down = target?.top === undefined ? undefined : target.top - (box?.top ?? 0);
    const sent = topFor(target?.place) ?? down;
    let at = sent ?? (view?.top ?? 0) - (box?.top ?? 0);
    let layout = fresh;
    let by = 0;
    if (sent === undefined && view?.size && !another) {
      // In other lanes, the row its reader rested at is the one that stays.
      const other = laneCount !== shown.layout.laneCount;
      const rested = other ? topFor(area()?.getPlace()) : undefined;
      if (rested !== undefined) by = rested - at;
      else {
        layout = holdRows(shown.layout, fresh, at + before, reach);
        // A scroll under way is not interfered with, until the top of the list comes near.
        if (!view.moving || at < size) {
          by = -layout.lead;
          layout = settleRows(layout);
        }
      }
      at += by;
    }
    const goal = wanted && places.get(wanted.key);
    if (goal !== undefined) {
      const { top, size: tall } = viewOf(layout, goal);
      const place = aligned(top, tall, size - before - after);
      const height = place.size;
      at = revealFrom(at + before, size - before - after, place.top, place.top + height) - before;
    }
    const from = at - reach;
    const to = at + size + reach;
    const near = new Set(rowsIn(layout, from, to));
    if (goal !== undefined) near.add(goal);
    const holder = focused === undefined ? undefined : places.get(focused);
    if (holder !== undefined)
      for (const index of [holder - 1, holder, holder + 1])
        if (index >= 0 && index < keys.length) near.add(index);
    const rows = [...near].sort((a, b) => a - b);
    return {
      revision: next.revision + 1,
      given,
      layout,
      known,
      laneWidth,
      rows,
      items: rows.map((index) => itemAt(given, layout, index)),
      from,
      to,
      by,
      another,
      left,
    };
  };
  /** What is to be on the page now. Asked again with nothing new, it answers the same. */
  const work = (): Stand => {
    const given = read();
    if (stale || given !== next.given) next = make(given);
    stale = false;
    return next;
  };

  /** Works out again what is to be on the page. Answers whether that takes a render. */
  const refresh = () => {
    stale = true;
    const stand = work();
    if (stand.layout === shown.layout && stand.by === 0 && sameNumbers(stand.rows, shown.rows)) {
      shown = stand;
      return false;
    }
    store.setState({ revision: stand.revision });
    return true;
  };

  const elementOf = (key: RowKey | undefined) =>
    [...watched].find(([, each]) => each === key)?.[0] as HTMLElement | undefined;
  /** What in a row takes the focus: the link of its item, before any other control. */
  const holderIn = (row: HTMLElement) =>
    row.querySelector<HTMLElement>(
      ':is([data-wui-component="list-item"], [data-wui-component="feed-card"])[data-part="link"]',
    ) ?? focusableElements(row)[0];
  /** Shows the row the reader is taken to, and gives it the focus they moved. */
  const arrive = () => {
    const index = wanted && shown.given.places.get(wanted.key);
    const element = wanted && elementOf(wanted.key);
    if (wanted === undefined || index === undefined || !element || !box) return;
    const row = viewOf(shown.layout, index);
    const { size: height = 0, before = 0, after = 0 } = area()?.getView() ?? {};
    const { top, size } = aligned(row.top, row.size, height - before - after);
    const end = box.top + top + size;
    const { key, focus } = wanted;
    if (sizes.has(key)) wanted = undefined;
    else wanted.focus = false;
    if (focus) holderIn(element)?.focus({ preventScroll: true });
    // Along with the first row, what stands before the list: no other row leads there.
    const first = top <= 0 && end <= height - before - after;
    area()?.reveal(first ? { top: 0, size: end } : { top: box.top + top, size });
  };
  /** The count `onReachEnd` was last called for. */
  let reached = 0;
  const go = (key: RowKey, focus: boolean, align?: ScrollToRowOptions["align"]) => {
    wanted = { key, focus, align };
    // On the page already, it is gone to at once.
    if (elementOf(key)) arrive();
    else refresh();
  };

  /** Tells the shell around where the lanes end: a pane it opens over them leaves whole ones. */
  const tellLanes = () => {
    const { layout, given } = shown;
    const { laneCount } = layout;
    const news = [laneCount, box?.width, given.gap].join();
    if (!list || !box || laneCount === 0 || news === told) return;
    told = news;
    const lane = laneWidthOf(box.width, laneCount, given.gap) + given.gap;
    const ends = Array.from({ length: laneCount }, (_, at) => lane * (at + 1) - given.gap);
    reportLanes(list, { ends, gap: given.gap });
  };

  /** Hears of the sizes of the rows on the page, each under the key it has there. */
  const watchRows = () => {
    const before = watched;
    watched = new Map();
    for (const item of Array.from(list?.children ?? [])) {
      const key = shown.given.keys[Number(item.getAttribute("aria-posinset")) - 1];
      const row = item.firstElementChild;
      if (key !== undefined && row) watched.set(row, key);
    }
    for (const row of before.keys()) if (!watched.has(row)) area()?.unwatch(row);
    for (const row of watched.keys()) if (!before.has(row)) area()?.watch(row);
  };

  const standing: ScrollRows = {
    sized: (entries, ofArea) => {
      const scroller = area();
      let changed = false;
      if (ofArea && list && scroller) {
        const top = scroller.topOf(list);
        const width = list.clientWidth;
        const grown = top - (box?.top ?? top);
        // What stands over the list became taller, or shorter: the reader of a row sees none of it.
        if (grown !== 0 && !scroller.getTarget() && scroller.getView().top > (box?.top ?? 0))
          scroller.shift(grown);
        if (width !== box?.width) {
          // The sizes at another width are no better than a guess, but for the rows still here.
          const here = new Set(watched.values());
          sizes = new Map([...sizes].filter(([key]) => here.has(key)));
          changed = true;
        }
        box = { top, width };
      }
      for (const { target, borderBoxSize } of entries) {
        const key = watched.get(target);
        if (key === undefined) continue;
        const size = borderBoxSize?.[0]?.blockSize ?? (target as HTMLElement).offsetHeight;
        const before = sizes.get(key);
        if (before !== undefined && Math.abs(before - size) < SAME) continue;
        sizes.set(key, size);
        changed = true;
      }
      if (changed) known += 1;
      const stirred = refresh();
      if (!stirred) {
        tellLanes();
        arrive();
      }
      return stirred;
    },
    moved: () => {
      const view = area()?.getView();
      if (view?.moving) wanted = undefined;
      if (!list || !box || !view?.size) return;
      const { layout, given, from, to } = shown;
      const at = view.top - box.top;
      const spare = (given.overscan * view.size) / 2;
      const settled =
        (layout.lead === 0 && !levels(layout, at, view.size, given.overscan)) ||
        (view.moving && at >= view.size);
      const above = from <= 0 || at - spare >= from;
      const below = to >= layout.height || at + view.size + spare <= to;
      if (!settled || !above || !below) refresh();
    },
    placeAt: (top) => {
      const { layout, given } = shown;
      const at = top - (box?.top ?? 0);
      const index = box && at < layout.height ? rowAt(layout, at) : undefined;
      const key = index === undefined ? undefined : given.keys[index];
      if (index === undefined || key === undefined) return undefined;
      return { key, offset: round((layout.tops[index] ?? 0) - at) };
    },
    boxOf: (key) => {
      const { layout, given } = shown;
      const index = given.places.get(key);
      if (index === undefined || !box) return undefined;
      return { top: box.top + (layout.tops[index] ?? 0), size: layout.sizes[index] ?? 0 };
    },
    count: () => shown.given.keys.length,
    getStand: () => {
      const { top = 0, before = 0 } = area()?.getView() ?? {};
      const { layout } = shown;
      return box && { layout, at: top + before - box.top, width: box.width, sizes, lanes };
    },
  };

  /** The index of the row `element` is in. */
  const rowOf = (element: Element | undefined): number | undefined => {
    let at: Element | null | undefined = element;
    while (at && at.parentElement !== list) at = at.parentElement;
    return at ? Number(at.getAttribute("aria-posinset")) - 1 : undefined;
  };
  const listeners = {
    focusin: (event: WeiUIEvent) => {
      const index = rowOf(event.target as Element);
      if (index !== undefined) focused = shown.given.keys[index];
    },
    focusout: () => {
      // A window left keeps the focus where it is, for when it comes back.
      if (!list?.contains(list.ownerDocument.activeElement)) focused = undefined;
    },
    keydown: (event: WeiUIEvent) => {
      const { layout, given } = shown;
      const from = rowOf(targetIn(event, FIELDS));
      const shifted = (event as { shiftKey?: boolean }).shiftKey === true;
      if (from === undefined || shifted || isShortcut(event) || isComposingKey(event)) return;
      const { size = 0, before = 0, after = 0 } = area()?.getView() ?? {};
      let move = MOVES[event.key ?? ""];
      if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && layout.laneCount > 1)
        move =
          (event.key === "ArrowRight") === (options.direction?.(list) !== "rtl")
            ? "after"
            : "before";
      if (move === undefined) return;
      let at = from;
      let to = rowBeside(layout, from, move, size - before - after);
      // A row on the page with nothing in it to focus is passed over.
      while (to !== undefined && to !== at) {
        const row = elementOf(given.keys[to]);
        if (row === undefined || holderIn(row)) break;
        at = to;
        to = rowBeside(layout, at, move, size - before - after);
      }
      const key = to === undefined || to === at ? undefined : given.keys[to];
      // At an end the key is the browser's: it scrolls to what is before the list, or after it.
      if (key === undefined) return;
      prevent(event);
      go(key, true);
    },
  };

  return {
    ...baseController(store),
    observe: (element) => {
      const root = element as HTMLElement | null | undefined;
      const scroller = area();
      if (!root) return () => {};
      if (!scroller) {
        warnOnce(
          "WUI101",
          describeDiagnostic(
            "A VirtualList is rendered outside a ScrollArea, and cannot tell which of its rows are in view",
            "render it inside a ScrollArea that has a height of its own",
          ),
        );
        return () => {};
      }
      list = root;
      const leave = scroller.join(standing);
      return () => {
        leave();
        for (const row of watched.keys()) scroller.unwatch(row);
        watched = new Map();
        reportLanes(root);
        told = "";
        list = undefined;
      };
    },
    getRevision: () => work().revision,
    rendered: () => {
      if (!list) return;
      const before = shown;
      const { by, another, layout, given, left } = next;
      if (another) area()?.keep();
      if (left) {
        lanes = new Map(left.lanes);
        sizes = new Map([...left.sizes, ...sizes]);
      } else if (another || layout.laneCount !== before.layout.laneCount) lanes = new Map();
      shown =
        by === 0 && !another && !left ? next : { ...next, by: 0, another: false, left: undefined };
      next = shown;
      if (layout.laneCount > 1)
        for (const index of shown.rows)
          lanes.set(given.keys[index] ?? "", layout.lanes[index] ?? 0);
      watchRows();
      if (by !== 0) area()?.shift(by);
      if (layout !== before.layout) area()?.placed(layout.height - before.layout.height, another);
      tellLanes();
      arrive();
      if (!box || shown.rows.length === 0) return;
      const { length } = given.keys;
      if (length === reached || (shown.rows.at(-1) ?? 0) < length - 1 - NEAR_END) return;
      reached = length;
      options.onReachEnd?.();
    },
    scrollToKey: (key, { align, focus = false } = {}) => go(key, focus, align),
    getItems: () => work().items,
    getRootProps: () => {
      const { given, layout } = work();
      const heading = layout.sections.find(
        (section) => section.heading >= 0 && !section.wide,
      )?.heading;
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root"),
          role: "list",
          "aria-label": live(options.label),
        },
        listeners,
        style: {
          "block-size": `${layout.height}px`,
          "--wui-virtual-list-lanes": Math.max(1, layout.laneCount),
          "--wui-virtual-list-gap": `${given.gap}px`,
          // What stays at the top of the view over the rows: focus does not go under it.
          "--wui-virtual-list-cover":
            heading === undefined ? undefined : `${layout.sizes[heading] ?? 0}px`,
        },
      };
    },
    getItemProps: ({ index, top, lane, span, wide }) => ({
      attributes: {
        ...semanticPart(COMPONENT, "item"),
        role: "listitem",
        "aria-posinset": index + 1,
        "aria-setsize": next.given.keys.length,
        "data-heading": span === undefined ? undefined : "",
        "data-wide": wide ? "" : undefined,
      },
      style: {
        "inset-block-start": `${top}px`,
        "block-size": span === undefined ? undefined : `${span}px`,
        "--wui-virtual-list-lane": lane,
      },
    }),
    getRowProps: () => ({ attributes: semanticPart(COMPONENT, "row") }),
  };
}
