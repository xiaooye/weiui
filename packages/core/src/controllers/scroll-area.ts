/*
 * A part of the page that scrolls by itself, and remembers where its reader is: which item, and how
 * far that is from the top of the view, so that the same item is there again after another size, a
 * turned phone or a way back. Sizes are read only where the browser has just worked them out (a
 * `ResizeObserver`, a scroll), and a scroll changes the state only at the ends.
 *
 * What is inside may stand its own rows (a VirtualList): it joins the area, hears of the view, and
 * says where its rows are. Any other item is known by its `data-keep`.
 */
import {
  partSelector,
  readDirection,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { listen } from "../listen";
import { allowsMotion } from "../motion-preference";
import { scrollsOn, targetIn, watchPull, watchSheetDrag } from "../press";
import { createStore } from "../store";
import { type RowKey, type RowsStand, revealFrom, SLIVER } from "../virtual-rows";
import { noteMove } from "./app-shell-around";
import {
  baseController,
  type Controller,
  clamp,
  isComposingKey,
  isShortcut,
  keyIs,
  type Live,
  live,
  pageTimers,
  prevent,
  round,
  updateStore,
} from "./shared";

export type { RowKey };

/** Which way it scrolls: up and down (`y`), or along the line (`x`). */
export type ScrollAxis = "x" | "y";
/** What pulling it down from its top does: asks for what is new, or takes it away. */
export type ScrollPull = "refresh" | "dismiss";

/** Where a reader is: which item, and how far its top is below the top of the view, in pixels. */
export interface ScrollPlace {
  key: RowKey;
  /** Below 0 while the item has begun above the view. */
  offset: number;
}

/** An item that is kept in view as it becomes another: the line being sung. */
export interface ScrollFollow {
  key: RowKey;
  /**
   * How far down the view it is brought: from 0, at its top, to 1, at its bottom, clear of what
   * lies over the two ends. @default 0.4
   */
  at?: number;
  /**
   * Leaves the view alone until the item ends below this much of it, or is out of it: a page read
   * aloud turns only now and then. @default every other item is brought to `at`
   */
  after?: number;
}

export interface ScrollAreaState {
  /** Whether nothing is left before what is in view. */
  atStart: boolean;
  /** Whether nothing is left after it. */
  atEnd: boolean;
  /**
   * The sign at its top: while a finger pulls (`pulling`), once letting go asks for what is new
   * (`ready`), and until that has come (`asked`).
   */
  refresh: "none" | "pulling" | "ready" | "asked";
  /**
   * How far down the middle of its first picture is, in pixels, where it scrolls along the line: its
   * buttons stand level with that, whatever is written under the pictures.
   */
  level?: number;
}

/** What an area shows, in pixels along the way it scrolls, as the page last said. */
export interface ScrollView {
  /** How far it has been scrolled. */
  readonly top: number;
  /** How much it shows: 0 before it is on the page, and while it is hidden. */
  readonly size: number;
  /** How much of that something else covers at its start, and at its end (its scroll padding). */
  readonly before: number;
  readonly after: number;
  /** Whether it is being scrolled now. */
  readonly moving: boolean;
}

/** Where an item stands, from the start of what the area holds. */
export interface ScrollBox {
  top: number;
  size: number;
}

/** Something inside the area that stands its own rows, and answers for them. */
export interface ScrollRows {
  /**
   * The page has new sizes: those of `rows` it had the area watch, and, with `area`, the area's or
   * of something else in it. Answers whether it stands anything elsewhere for it.
   */
  sized(rows: readonly ResizeObserverEntry[], area: boolean): boolean;
  /** The view moved, or has come to rest. */
  moved(): void;
  /** Where the reader of a view that begins at `top` is, unless that is past its last row. */
  placeAt(top: number): ScrollPlace | undefined;
  boxOf(key: RowKey): ScrollBox | undefined;
  count(): number;
  /** How they stand now, once the page has told of their sizes. */
  getStand(): RowsStand | undefined;
}

export interface ScrollAreaOptions {
  /** Which way it scrolls. @default "y" */
  axis?: Live<ScrollAxis>;
  /** What it holds: its name for a screen reader, which then finds it as a region of the page. */
  label?: Live<string | undefined>;
  /** The ID of the element that names it. */
  labelledBy?: Live<string | undefined>;
  /**
   * Remembers where its reader was under this name, until the page is left: an area that comes
   * back, or is given the name again, begins there. With another name, or none, it holds something
   * else, which begins at its top. `anchor` is used over it.
   */
  restoreKey?: Live<string | undefined>;
  /**
   * Where it begins: with this item, this far from the top. Given another one later, it goes there
   * at once, unless that is the one `onAnchor` last told: the reader is there already.
   */
  anchor?: Live<ScrollPlace | null | undefined>;
  /** Called with where the reader is, each time the scrolling stops and as the area goes. */
  onAnchor?: (place: ScrollPlace) => void;
  /** What a finger does that pulls it down from its top; `onPull` is called for it. */
  pull?: Live<ScrollPull | undefined>;
  /**
   * Called when a pull was long enough, with what it asks for. For `refresh`, the sign at the top
   * stays until the promise this gives back is settled.
   */
  onPull?: (pull: ScrollPull) => unknown;
  /**
   * Called when little is left to scroll to, the time to add more: once for what it holds, and again
   * as the reader comes back from farther up.
   */
  onReachEnd?: () => void;
  /** How much is left to scroll, in pixels, as `onReachEnd` is called. @default 1200 */
  reachMargin?: Live<number>;
  /** It holds items side by side: the arrow keys go from one to the next. @default false */
  lane?: Live<boolean>;
  /**
   * Keeps this item in view, by its key in a VirtualList or its `data-keep`. It stops as soon as the
   * reader scrolls, until `follow` is taken away and given again.
   */
  follow?: Live<ScrollFollow | null | undefined>;
  /** Called with `false` when the reader scrolls away from what is followed. */
  onFollowChange?: (following: boolean) => void;
}

export interface ScrollAreaController extends Controller<ScrollAreaState> {
  /**
   * For a runtime to call with what scrolls and what it holds, once they are on the page: follows
   * their sizes and the scrolling, and begins where the reader is to be. Gives back the way to stop.
   */
  observe(viewport: unknown, content?: unknown): () => void;
  /** What of its options decides where it goes, the same text while it says the same. */
  getRules(): string;
  /** For a runtime to call before the page is painted, once `getRules()` says something else. */
  sync(): void;
  /** Scrolls on by most of a view, forwards or back. */
  step(way: 1 | -1): void;
  getView(): ScrollView;
  /** The place the reader is still to be put at, or how far down: nothing once they are there. */
  getTarget(): { readonly place?: ScrollPlace; readonly top?: number } | undefined;
  /** Where the reader is: as the view last came to rest, or as it stands now if it moved since. */
  getPlace(): ScrollPlace | undefined;
  /** Something inside stands its own rows from now on. Gives back the way to leave. */
  join(rows: ScrollRows): () => void;
  /** How `rows` stood when the reader was last here, for as long as they are being put back. */
  getStand(rows: ScrollRows): RowsStand | undefined;
  /** Tells whoever joined of each new size of `row`, until `unwatch`. */
  watch(row: Element): void;
  unwatch(row: Element): void;
  /** How far down what it scrolls `element` begins. */
  topOf(element: HTMLElement): number;
  /** Takes down where the reader is, before what they look at becomes another list. */
  keep(): void;
  /** Scrolls no farther than it takes to show an item: the reader went to it. */
  reveal(box: ScrollBox): void;
  /** Moves the view by as much as what is before it has grown, so that the reader sees no change. */
  shift(distance: number): void;
  /**
   * Rows were stood anew, and what the area holds is longer by `grown`: a place that was not there
   * yet is gone to. `another`: they are those of another list than before.
   */
  placed(grown: number, another: boolean): void;
  getRootProps(): WeiDOMProps;
  /** What scrolls. */
  getViewportProps(): WeiDOMProps;
  /** What it holds. */
  getContentProps(): WeiDOMProps;
  /** The button at the start of an area that scrolls along the line, for a mouse. */
  getPreviousProps(): WeiDOMProps;
  getNextProps(): WeiDOMProps;
  /** The sign that something new is asked for. */
  getRefreshProps(): WeiDOMProps;
}

const COMPONENT = "scroll-area";
/** What answers the arrow keys itself. */
const OWN_ARROWS =
  'input, textarea, select, video, audio, [contenteditable], [role="slider"], [role="tablist"], [role="radiogroup"], [role="menu"], [role="listbox"]';
/** What of an item of a lane the arrow keys go to: the first of these. */
const LANE_STOPS = 'a[href], button:not(:disabled), [tabindex="0"]';
/** The scrolling has stopped when nothing has moved for this long, in milliseconds. */
const REST = 150;
/** How long the view glides to an item it follows, in milliseconds. */
const GLIDE = 320;
/** How far down a finger pulls to ask for what is new, in pixels. */
const REFRESH_DISTANCE = 72;
/** How much of a view a press on one of its buttons scrolls by. */
const STEP = 0.85;

/** Where a reader is: by an item, where there is one, and in pixels; and how the lists stood. */
interface Kept {
  place?: ScrollPlace;
  top?: number;
  rows?: readonly (RowsStand | undefined)[];
}

/** Where readers were, by `restoreKey`, the latest last. Written only by an area on a page. */
const remembered = new Map<string, Kept>();
const REMEMBERED = 200;
function remember(name: string, kept: Kept) {
  remembered.delete(name);
  remembered.set(name, kept);
  const [oldest] = remembered.keys();
  if (remembered.size > REMEMBERED && oldest !== undefined) remembered.delete(oldest);
}

/** `cubic-bezier(0.3, 0, 0, 1)`, the emphasized easing: how far a glide is at `time`, 0 to 1. */
function emphasized(time: number): number {
  let low = 0;
  let high = 1;
  for (let turn = 0; turn < 16; turn += 1) {
    const at = (low + high) / 2;
    if (0.9 * at * (1 - at) ** 2 + at ** 3 < time) low = at;
    else high = at;
  }
  return low * low * (3 - 2 * low);
}

const pixels = (length: string | undefined) => Number.parseFloat(length ?? "") || 0;

/** Where `element` stands in what `viewport` scrolls, whatever else moves or scales the two. */
function boxIn(
  viewport: HTMLElement,
  element: HTMLElement,
  vertical: boolean,
  mirrored: boolean,
): ScrollBox {
  let top = 0;
  for (
    let at: HTMLElement | null = element;
    at !== null && at !== viewport;
    at = at.offsetParent as HTMLElement | null
  )
    top += vertical
      ? at.offsetTop + (at === element ? 0 : at.clientTop)
      : at.offsetLeft + (at === element ? 0 : at.clientLeft);
  const size = vertical ? element.offsetHeight : element.offsetWidth;
  return { top: mirrored ? viewport.clientWidth - top - size : top, size };
}

const samePlace = (a: ScrollPlace | undefined, b: ScrollPlace | undefined) =>
  a?.key === b?.key && a?.offset === b?.offset;

/**
 * An area that scrolls. Until the reader scrolls it stays with the place it was given; from then on
 * it is theirs: whatever changes size above what they look at moves out of their sight.
 */
export function createScrollAreaController(options: ScrollAreaOptions = {}): ScrollAreaController {
  const store = createStore<ScrollAreaState>({ atStart: true, atEnd: true, refresh: "none" });
  const isVertical = () => live(options.axis ?? "y") === "y";
  const lists = new Set<ScrollRows>();

  let viewport: HTMLElement | undefined;
  let content: HTMLElement | undefined;
  let view: ScrollView = { top: 0, size: 0, before: 0, after: 0, moving: false };
  /** Which way the page has it scroll now: `axis` may say another before the page does. */
  let vertical = isVertical();
  /** The view's other side, all there is to scroll through, and whether the line runs leftwards. */
  let across = 0;
  let length = 0;
  let mirrored = false;

  /* Where the reader is. */
  /** The name and the anchor it was last given, and the place `onAnchor` told last. */
  let name: string | undefined;
  let given: ScrollPlace | undefined;
  let told: ScrollPlace | undefined;
  /** Where they were when the view last came to rest; and where they are still to be put. */
  let kept: Kept | undefined;
  let target: Kept | undefined;
  /** Whether the view has moved since `kept` was taken. */
  let stale = false;

  /** Where its options, read now, send the reader, if that is news. */
  const sent = (): Kept | undefined => {
    const anchor = live(options.anchor) ?? undefined;
    if (anchor && !samePlace(anchor, given) && !samePlace(anchor, told)) return { place: anchor };
    const called = live(options.restoreKey);
    if (called === name) return undefined;
    if (anchor) return { place: anchor };
    return (called !== undefined && remembered.get(called)) || { top: 0 };
  };
  /** Takes in the options. Answers whether they send the reader somewhere. */
  const take = () => {
    const goal = sent();
    name = live(options.restoreKey);
    given = live(options.anchor) ?? undefined;
    if (goal === undefined) return false;
    told = goal.place;
    kept = goal;
    target = goal;
    stale = false;
    return true;
  };
  take();

  const frame = (run: () => void) =>
    viewport?.ownerDocument.defaultView?.requestAnimationFrame(run);
  /** Reads which way the line runs, with the rest of its style: a page may turn at the same size. */
  const face = () => {
    const style = viewport?.ownerDocument.defaultView?.getComputedStyle(viewport);
    mirrored = !vertical && style?.direction === "rtl";
    return style;
  };
  const read = () => {
    if (viewport === undefined) return 0;
    return vertical ? viewport.scrollTop : viewport.scrollLeft * (mirrored ? -1 : 1);
  };
  /** Scrolls there at once: the browser keeps it within what there is. */
  const put = (top: number) => {
    if (viewport === undefined || top === view.top) return;
    if (vertical) viewport.scrollTop = top;
    else viewport.scrollLeft = mirrored ? -top : top;
    const now = read();
    if (vertical) noteMove(viewport, now - view.top);
    view = { ...view, top: now };
  };

  /** Items that are not in a list: what the consumer marked with `data-keep`. */
  const items = () =>
    Array.from((content ?? viewport)?.querySelectorAll<HTMLElement>("[data-keep]") ?? []);
  const boxOf = (key: RowKey): ScrollBox | undefined => {
    for (const list of lists) {
      const box = list.boxOf(key);
      if (box !== undefined) return box;
    }
    const item = items().find((each) => each.dataset.keep === String(key));
    return item && viewport && boxIn(viewport, item, vertical, mirrored);
  };
  const placeNow = (): ScrollPlace | undefined => {
    const top = view.top + view.before;
    const places = [...lists]
      .map((list) => list.placeAt(top))
      .filter((place) => place !== undefined);
    // Of several lists, the one the view is in: its row is the nearest.
    if (places.length > 0) return places.reduce((a, b) => (b.offset < a.offset ? b : a));
    // Items without a box tell nothing: the area is hidden.
    if (lists.size > 0 || !viewport?.clientHeight) return undefined;
    for (const item of items()) {
      const box = boxIn(viewport, item, vertical, mirrored);
      if (box.top + box.size > top + SLIVER)
        return { key: item.dataset.keep ?? "", offset: round(box.top - top) };
    }
    return undefined;
  };
  /** Takes down where the reader is, while the view and what it holds are still in step. */
  const keep = () => {
    if (view.size === 0) return;
    const left = kept?.rows;
    const rows =
      lists.size > 0 ? [...lists].map((list, at) => list.getStand() ?? left?.[at]) : left;
    const same = !stale && kept !== undefined;
    kept = same ? { ...kept, rows } : { place: placeNow(), top: view.top, rows };
    stale = false;
    if (name !== undefined) remember(name, kept);
  };
  const report = () => {
    const place = kept?.place;
    if (place === undefined || samePlace(place, told)) return;
    told = place;
    options.onAnchor?.(place);
  };

  /** How much it held as more was asked for, until the reader rests away from the end. */
  let asked: number | undefined;
  const look = () => {
    if (view.size === 0) return;
    const left = length - view.size - view.top;
    updateStore(store, { atStart: view.top <= 1, atEnd: left <= 1 });
    if (left > (live(options.reachMargin) ?? 1200)) {
      if (!view.moving) asked = undefined;
      return;
    }
    let held = lists.size > 0 ? 0 : length;
    for (const list of lists) held += list.count();
    if (held === 0 || asked === held) return;
    asked = held;
    options.onReachEnd?.();
  };
  /** Puts the view there, and tells whoever stands rows for it. */
  const move = (top: number) => {
    const before = view.top;
    put(top);
    if (view.top === before) return;
    for (const list of lists) list.moved();
    look();
  };

  /**
   * Puts the reader where they are to be, again and again as more comes in and is measured, until
   * they do something themselves. Once all there is has been measured (`final`) they are there: or
   * the item is not, and they are to be put at it still.
   */
  const arrive = (final = false) => {
    if (target === undefined || view.size === 0) return;
    const { place, top } = target;
    const box = place && boxOf(place.key);
    const filled = lists.size === 0 || [...lists].some((list) => list.count() > 0);
    const instead = place === undefined || filled ? top : undefined;
    const goal = box && place ? box.top - place.offset - view.before : instead;
    if (goal === undefined) return;
    // A browser rounds where things are: where all stands as it did, so does the view.
    move(top !== undefined && Math.abs(goal - top) < 1 ? top : goal);
    if (final && (box || Math.abs(view.top - Math.max(0, goal)) <= 1)) target = undefined;
  };

  /* The item that is followed. */
  let glide: { from: number; to: number; frame: number | undefined } | undefined;
  const stopGlide = () => {
    if (glide?.frame !== undefined)
      viewport?.ownerDocument.defaultView?.cancelAnimationFrame(glide.frame);
    glide = undefined;
  };
  /** The key the view was last brought to, and whether the reader has scrolled away since. */
  let followed: RowKey | undefined;
  let released = false;
  const follow = (instantly: boolean) => {
    const wanted = live(options.follow);
    if (!wanted) {
      followed = undefined;
      released = false;
      return;
    }
    if (released || followed === wanted.key || view.size === 0) return;
    const box = boxOf(wanted.key);
    if (box === undefined) return;
    followed = wanted.key;
    const { at = 0.4, after } = wanted;
    const ends = box.top + box.size - view.top;
    if (after !== undefined && box.top >= view.top + view.before && ends <= view.size * after)
      return;
    stopGlide();
    target = undefined;
    const room = view.size - view.before - view.after - box.size;
    const to = clamp(box.top - view.before - at * room, 0, Math.max(0, length - view.size));
    stale = true;
    if (Math.abs(to - view.top) < 1) return;
    const arrived = () => {
      keep();
      report();
    };
    if (instantly || !allowsMotion(viewport)) {
      move(to);
      return arrived();
    }
    let began: number | undefined;
    const run = { from: view.top, to, frame: undefined as number | undefined };
    glide = run;
    const step = (now: number) => {
      if (glide !== run) return;
      began ??= now;
      const time = (now - began) / GLIDE;
      if (time < 1) {
        move(run.from + (run.to - run.from) * emphasized(time));
        run.frame = viewport?.ownerDocument.defaultView?.requestAnimationFrame(step);
        return;
      }
      glide = undefined;
      move(run.to);
      arrived();
    };
    run.frame = viewport?.ownerDocument.defaultView?.requestAnimationFrame(step);
  };

  /** The reader went elsewhere: what is followed is let be, until it is given anew. */
  const leave = () => {
    if (!live(options.follow) || released) return;
    released = true;
    options.onFollowChange?.(false);
  };

  /* The reader's own scrolling. */
  let touching = false;
  let swipeFrom: number | undefined;
  // A browser can leave two pages in view after a swipe. Only settle a full-width centre
  // snap, once the finger and the momentum are gone, before remembering the visible item.
  const settlePage = () => {
    if (!viewport || !content || vertical || target || glide || lists.size || live(options.follow))
      return;
    const { size, top, before, after } = view;
    if (!size || before || after || top <= SLIVER || top >= length - size - SLIVER) return;
    const count = content.childElementCount;
    if (count < 2) return;
    const width = length / count;
    const index = Math.round(top / width);
    const goal = index * width;
    if (Math.abs(width - size) > SLIVER || Math.abs(top - goal) <= SLIVER) return;
    const snap = face()?.scrollSnapType;
    if ((snap !== "inline mandatory" && snap !== "x mandatory") || read() !== top) return;
    const owner = viewport.ownerDocument.defaultView;
    const page = content.children.item(index);
    if (!owner || !(page instanceof owner.HTMLElement)) return;
    const style = owner.getComputedStyle(page);
    if (style.scrollSnapAlign !== "center" || style.scrollSnapStop !== "always") return;
    const box = boxIn(viewport, page, false, mirrored);
    if (Math.abs(box.size - size) > SLIVER || Math.abs(box.top - goal) > SLIVER) return;
    put(box.top);
    stale = true;
  };
  let resting = () => {};
  const rest = () => {
    if (touching) return;
    if (swipeFrom !== undefined && Math.abs(view.top - swipeFrom) > SLIVER) settlePage();
    swipeFrom = undefined;
    view = { ...view, moving: false };
    keep();
    for (const list of lists) list.moved();
    look();
    report();
  };
  const restSoon = () => {
    resting();
    resting = pageTimers(rest, REST);
  };
  const scrolled = () => {
    if (!vertical && !view.moving) face();
    const top = read();
    // Where it was just put is no news; nor is what the browser makes of an area it hides.
    if (top === view.top || view.size === 0) return;
    target = undefined;
    stopGlide();
    view = { ...view, top, moving: true };
    stale = true;
    for (const list of lists) list.moved();
    look();
    restSoon();
    leave();
  };
  /** Brings an item the reader went to into view, the least that takes. */
  const reveal = ({ top, size }: ScrollBox) => {
    if (view.size === 0) return;
    const shown = view.size - view.before - view.after;
    const to = Math.max(
      0,
      revealFrom(view.top + view.before, shown, top, top + size) - view.before,
    );
    if (Math.abs(to - view.top) < 1) return;
    target = undefined;
    stopGlide();
    view = { ...view, moving: false };
    move(to);
    stale = true;
    restSoon();
    leave();
  };
  /** What the keyboard comes to along a line is shown whole: browsers make do with a part of it. */
  const showFocused = (event: Event) => {
    const on = targetIn(event as WeiUIEvent & Event) as HTMLElement | undefined;
    if (vertical || !viewport || !on || on === viewport || !on.matches(":focus-visible")) return;
    const { top, size } = boxIn(viewport, on, vertical, mirrored);
    const shown = view.size - view.before - view.after;
    const from = top - view.before - view.top;
    // One that snaps might go back to where it cuts it: not from where that begins.
    const snaps = face()?.scrollSnapType !== "none" && (from < 0 || from + size > shown);
    reveal({ top, size: snaps ? shown + 1 : size });
  };

  /* Sizes. */
  let sizes: ResizeObserver | undefined;
  const rows = new Set<Element>();
  /** Whether the area itself is left out until the next frame, and the rows that wait for it too. */
  let apart = false;
  let late: Set<Element> | undefined;
  const watchArea = () => {
    if (viewport) sizes?.observe(viewport);
    if (content) sizes?.observe(content);
  };
  /**
   * Leaves the area for the next frame, and with `rowsToo` new rows: what a new size changes in turn
   * can be told in the same frame only of what lies deeper, and the browser reports the rest as an
   * error.
   */
  const holdSizes = (rowsToo: boolean) => {
    if (rowsToo) late ??= new Set();
    if (apart) return;
    apart = true;
    if (viewport) sizes?.unobserve(viewport);
    if (content) sizes?.unobserve(content);
    frame(() => {
      const waiting = late;
      apart = false;
      late = undefined;
      watchArea();
      for (const row of waiting ?? []) if (rows.has(row)) sizes?.observe(row);
    });
  };
  /** Whether a reader at rest loses their item as what is above it grows: nothing else holds it. */
  const slips = () =>
    !stale &&
    lists.size === 0 &&
    !viewport?.ownerDocument.defaultView?.CSS?.supports?.("overflow-anchor", "auto");
  const measure = () => {
    if (viewport === undefined) return;
    const { clientWidth, clientHeight } = viewport;
    const [size, other] = vertical ? [clientHeight, clientWidth] : [clientWidth, clientHeight];
    if (size === 0 || other === 0) {
      // Hidden: nothing is worked out, and where the reader was stays as it is.
      keep();
      view = { ...view, size: 0, moving: false };
      return;
    }
    if (view.size === 0) target ??= kept;
    else if (view.top > 0 && (other !== across || slips())) {
      keep();
      target ??= kept;
    }
    const style = face();
    across = other;
    length = vertical ? viewport.scrollHeight : viewport.scrollWidth;
    const [start, end] = vertical
      ? [style?.scrollPaddingTop, style?.scrollPaddingBottom]
      : [style?.scrollPaddingInlineStart, style?.scrollPaddingInlineEnd];
    const top = read();
    // Moved without a word of it yet, by the page or by the browser as something above it grew, the
    // reader is there now: but not where a view ends up as what it holds becomes shorter.
    const isNews =
      view.size > 0 &&
      target === undefined &&
      (top > view.top || (top < view.top && top < length - size - 1));
    view = { ...view, size, before: pixels(start), after: pixels(end), top };
    if (isNews) {
      stale = true;
      restSoon();
    }
    const picture = vertical ? null : viewport.querySelector(partSelector("image", "root"));
    const shown = picture && boxIn(viewport, picture as HTMLElement, true, false);
    updateStore(store, { level: shown?.size ? shown.top + shown.size / 2 : undefined });
  };
  /** It scrolls the other way from now on: the page is asked again, and the reader put back. */
  const turn = () => {
    vertical = isVertical();
    swipeFrom = undefined;
    view = { ...view, top: 0, size: 0, moving: false };
    stale = false;
    viewport?.scrollTo({ left: 0, top: 0, behavior: "instant" });
    if (viewport && !apart) sizes?.observe(viewport);
  };
  const sized = (entries: readonly ResizeObserverEntry[]) => {
    const ofRows = entries.filter(({ target: at }) => at !== viewport && at !== content);
    const ofArea = ofRows.length < entries.length;
    if (ofArea) measure();
    if (view.size === 0) return;
    let stirred = false;
    for (const list of lists) stirred = list.sized(ofRows, ofArea) || stirred;
    // Rows about to be stood anew say so themselves, with what that makes of the rest (`placed`).
    if (stirred) return holdSizes(!ofArea);
    arrive(true);
    if (!ofArea) return;
    look();
    if (glide === undefined) followed = undefined;
    follow(true);
  };

  /**
   * Has `which` stand their rows for the room there is. The browser tells of it only after the first
   * layout, which rows guessed for another width would have been in.
   */
  const sizeRows = (which: Iterable<ScrollRows>) => {
    const [first] = which;
    if (first === undefined || viewport === undefined) return;
    measure();
    if (view.size > 0) for (const list of which) list.sized([], true);
  };

  /* A finger that pulls from the top. */
  let pulling: { kind: ScrollPull; stop: () => void } | undefined;
  const fromTop = (area: HTMLElement) => (down: boolean, on: Element | null) =>
    down && view.top <= 0 && !scrollsOn(on, area, true);
  const pullForNew = (area: HTMLElement) => {
    const root = area.parentElement ?? area;
    const done = () => {
      updateStore(store, { refresh: "none" });
      root.style.removeProperty("--wui-scroll-area-pull");
    };
    return watchPull(area, {
      takes: (down, on) => store.getState().refresh === "none" && fromTop(area)(down, on),
      pulled: (distance) => {
        const share = clamp(distance / REFRESH_DISTANCE, 0, 1);
        root.style.setProperty("--wui-scroll-area-pull", String(share));
        updateStore(store, { refresh: share < 1 ? "pulling" : "ready" });
      },
      ended: (release) => {
        if (release === undefined || release.distance < REFRESH_DISTANCE) return done();
        updateStore(store, { refresh: "asked" });
        // What it fails with is still the consumer's to hear of.
        Promise.resolve(options.onPull?.("refresh")).finally(done);
      },
    });
  };
  const hearPulls = () => {
    const kind = viewport && isVertical() ? live(options.pull) : undefined;
    if (kind === pulling?.kind) return;
    pulling?.stop();
    pulling = undefined;
    if (viewport === undefined || kind === undefined) return;
    const area = viewport;
    const stop =
      kind === "refresh"
        ? pullForNew(area)
        : watchSheetDrag(
            // What goes with the finger is the pane of the shell the area fills, or else the area.
            area.closest(partSelector("app-shell", "pane")) ?? area.parentElement,
            () => options.onPull?.("dismiss"),
            { by: area, takes: fromTop(area) },
          );
    pulling = { kind, stop };
  };

  /**
   * In a lane the arrows go from one item to the next, Home and End to the first and the last: to
   * the link or the button of each. A control that uses them itself keeps them.
   */
  const alongLane = (event: WeiUIEvent) => {
    const { defaultPrevented, target } = event;
    if (defaultPrevented || isShortcut(event) || isComposingKey(event)) return;
    const on = target as Partial<Element> | null | undefined;
    if (on?.closest?.(OWN_ARROWS)) return;
    const items = Array.from((event.currentTarget as Element).firstElementChild?.children ?? []);
    const at = items.findIndex((item) => item.contains(target as Node | null));
    if (at < 0) return;
    const rtl = readDirection(event.currentTarget) === "rtl";
    const way = keyIs(event, "ArrowRight") ? 1 : keyIs(event, "ArrowLeft") ? -1 : 0;
    const to = keyIs(event, "Home")
      ? 0
      : keyIs(event, "End")
        ? items.length - 1
        : way === 0
          ? at
          : at + (rtl ? -way : way);
    const next = to === at ? undefined : items[to]?.querySelector<HTMLElement>(LANE_STOPS);
    if (!next) return;
    prevent(event);
    // The browser brings it into view, past its neighbours, where the snapping takes over.
    next.focus();
  };
  const buttonProps = (part: "previous" | "next", way: 1 | -1): WeiDOMProps => {
    const { atStart, atEnd, level } = store.getState();
    return {
      attributes: {
        ...semanticPart(COMPONENT, part),
        type: "button",
        // The keyboard scrolls the area itself.
        tabindex: -1,
        hidden: part === "previous" ? atStart : atEnd,
      },
      listeners: { click: () => step(way) },
      style: { "inset-block-start": level === undefined ? undefined : `${level}px` },
    };
  };
  const step = (way: 1 | -1) => {
    face();
    const by = way * view.size * STEP * (mirrored ? -1 : 1);
    viewport?.scrollBy({
      [vertical ? "top" : "left"]: by,
      behavior: allowsMotion(viewport) ? "smooth" : "instant",
    });
  };

  return {
    ...baseController(store),
    observe: (scroller, holder) => {
      const element = scroller as HTMLElement | null | undefined;
      const page = element?.ownerDocument?.defaultView;
      if (!element || !page) return () => {};
      viewport = element;
      content = (holder as HTMLElement | null | undefined) ?? undefined;
      if (typeof page.ResizeObserver === "function") {
        sizes = new page.ResizeObserver(sized);
        watchArea();
        for (const row of rows) sizes.observe(row);
        sizeRows(lists);
      } else sized([{ target: element } as unknown as ResizeObserverEntry]);
      const quiet = { passive: true };
      const act = () => {
        swipeFrom = undefined;
        target = undefined;
        stopGlide();
      };
      const lift = (event: Event) => {
        touching = false;
        if (event.type === "touchcancel") swipeFrom = undefined;
        if (view.moving || (swipeFrom !== undefined && view.top !== swipeFrom)) restSoon();
        else swipeFrom = undefined;
      };
      const stops = [
        listen(element, "scroll", scrolled, quiet),
        listen(element, "focusin", showFocused),
        // Whatever the reader does here, they are where they want to be.
        ...["wheel", "pointerdown", "keydown"].map((type) => listen(element, type, act, quiet)),
        listen(
          element,
          "touchstart",
          () => {
            act();
            if (!vertical && !touching) swipeFrom = view.top;
            touching = true;
          },
          quiet,
        ),
        listen(element, "touchend", lift, quiet),
        listen(element, "touchcancel", lift, quiet),
      ];
      hearPulls();
      return () => {
        const news = stale;
        keep();
        if (news) report();
        for (const stop of stops) stop();
        resting();
        stopGlide();
        pulling?.stop();
        pulling = undefined;
        sizes?.disconnect();
        sizes = undefined;
        apart = false;
        late = undefined;
        touching = false;
        swipeFrom = undefined;
        viewport = undefined;
        content = undefined;
        view = { ...view, size: 0, moving: false };
      };
    },
    getRules: () => {
      const { axis, restoreKey, anchor, pull, follow: item } = options;
      return JSON.stringify([axis, restoreKey, anchor, pull, item].map(live));
    },
    sync: () => {
      if (sent() !== undefined) keep();
      if (take()) {
        arrive();
        if (viewport && !apart) sizes?.observe(viewport);
      }
      if (isVertical() !== vertical) turn();
      hearPulls();
      // Once the browser has worked out where the item is; asked for now, it would have to twice.
      if (live(options.follow) || followed !== undefined || released) frame(() => follow(false));
    },
    step,
    getView: () => view,
    getTarget: () => sent() ?? target,
    getPlace: () => {
      if (stale) keep();
      return stale ? undefined : kept?.place;
    },
    getStand: (list) => (sent() ?? target)?.rows?.[[...lists].indexOf(list)],
    join: (list) => {
      lists.add(list);
      if (viewport && !apart) sizes?.observe(viewport);
      sizeRows([list]);
      return () => {
        // Its rows are still where the reader sees them.
        keep();
        lists.delete(list);
      };
    },
    watch: (row) => {
      rows.add(row);
      if (late) late.add(row);
      else sizes?.observe(row);
    },
    unwatch: (row) => {
      rows.delete(row);
      sizes?.unobserve(row);
    },
    topOf: (element) => (viewport ? boxIn(viewport, element, true, false).top : 0),
    keep,
    reveal,
    shift: (distance) => {
      put(view.top + distance);
      if (glide === undefined) return;
      glide.from += distance;
      glide.to += distance;
    },
    placed: (grown, another) => {
      if (another && sent() === undefined) stale = true;
      length += grown;
      arrive();
      look();
    },
    getRootProps: () => {
      const { atStart, atEnd } = store.getState();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root", {
            orientation: isVertical() ? "vertical" : "horizontal",
          }),
          "data-at-start": atStart ? "" : undefined,
          "data-at-end": atEnd ? "" : undefined,
        },
      };
    },
    getViewportProps: () => {
      const { atStart, atEnd } = store.getState();
      const lane = !isVertical() && live(options.lane ?? false);
      const label = live(options.label);
      const labelledBy = live(options.labelledBy);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "viewport"),
          role: label || labelledBy ? "region" : undefined,
          "aria-label": labelledBy ? undefined : label,
          "aria-labelledby": labelledBy,
          // The keyboard scrolls it; with nothing to scroll it is no stop on the way.
          tabindex: atStart && atEnd ? -1 : 0,
        },
        ...(lane ? { listeners: { keydown: alongLane } } : {}),
      };
    },
    getContentProps: () => ({ attributes: semanticPart(COMPONENT, "content") }),
    getPreviousProps: () => buttonProps("previous", -1),
    getNextProps: () => buttonProps("next", 1),
    getRefreshProps: () => {
      const { refresh } = store.getState();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "refresh", { state: refresh }),
          // It says that something loads only once it does.
          "aria-hidden": refresh === "asked" ? undefined : "true",
        },
      };
    },
  };
}
