/*
 * Pictures as large as the room they are looked at in. Fingers, the wheel and keys make one larger,
 * move it, turn to the next and pull it away.
 *
 * A gesture writes the `transform` of two elements itself, the track of all slides and the picture
 * looked at, and reads the page only as it begins: a runtime renders when another picture is turned
 * to, and never for a move. Where the picture rests, CSS brings it there (`data-glide`).
 */
import { partSelector, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createDrift } from "../drift";
import {
  type LocalizedOptions,
  localized,
  type MediaViewerStrings,
  mediaViewerStrings,
} from "../i18n";
import { allowsMotion } from "../motion-preference";
import { imagePart } from "../parts";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  fieldValue,
  isComposingKey,
  isShortcut,
  type Live,
  live,
  prevent,
  round,
  updateStore,
} from "./shared";

/** One picture of a viewer, or whatever a runtime draws in its place. */
export interface MediaViewerItem {
  id: string;
  src?: string;
  srcSet?: string;
  alt?: string;
  /** Its shape, width by height. Told from the picture once that is there. */
  ratio?: number;
  /** A small picture for the rail; without one the rail shows its number. */
  thumbnail?: string;
  caption?: string;
}
/** `single`: one after the other. `spread`: two side by side. `strip`: one below the other. */
export type MediaViewerLayout = "single" | "spread" | "strip";
/**
 * How a page is read in parts: a wide one in its two `halves`, any in its upper and lower one
 * (`rows`), or in `quarters`.
 */
export type MediaViewerPanes = "halves" | "rows" | "quarters";

/** A picture that is on the page. */
export interface ViewerPage {
  key: string;
  item: MediaViewerItem;
  index: number;
  /** Whether the picture itself is to be there, or only its place. */
  near: boolean;
}
/** What is seen at once: a picture, or two. */
export interface ViewerSheet {
  key: string;
  /** Its place among all of them. */
  index: number;
  current: boolean;
  pages: readonly ViewerPage[];
}

/** A place in the pictures. */
export interface ViewerPlace {
  /** The picture, by its ID. */
  item: string;
  /** Of one read in `panes`: which, from 0. */
  pane?: number;
  /** In a strip: the share of the picture that is above the line that is read, 0 to 1. */
  share?: number;
}
export interface ViewerPlaceNow extends Required<ViewerPlace> {
  index: number;
  /** How many parts the picture is read in. */
  panes: number;
}

export interface MediaViewerState {
  at: number;
  playing: boolean;
  /** Whether what lies over the pictures shows, while the viewer holds that itself. */
  chrome: boolean;
  /** How many parts are read of the page that is looked at. */
  panes: number;
  /** Whether the picture is larger than its place. */
  large: boolean;
  /** The picture the scrubber stands at while it is moved. */
  scrub: number | undefined;
  /** The part of the page that is read, of one read in `panes`. */
  pane: number;
  /** How wide a strip is against its column. */
  scale: number;
  /** Whether the grid of all pictures shows, and the pictures of it that are on the page. */
  overview: boolean;
  cells: { readonly from: number; readonly to: number; readonly columns: number };
  /** The places of the rail that are on the page, once it was scrolled. */
  rail: { readonly from: number; readonly to: number } | undefined;
  /** Of a strip that loads nothing ahead: the pictures that were seen, near the one that is read. */
  shown: readonly number[];
  /** Another number each time the shape of a picture was learnt, or one failed. */
  known: number;
}

export interface MediaViewerOptions extends LocalizedOptions<MediaViewerStrings> {
  items: Live<readonly MediaViewerItem[]>;
  /** The picture shown at first, by its place. @default 0 */
  defaultAt?: number;
  at?: () => number | undefined;
  onAtChange?: (at: number) => void;
  /** @default "single" */
  layout?: Live<MediaViewerLayout | undefined>;
  /** Whether it is read from right to left: the next picture is at the left. @default false */
  rtl?: Live<boolean | undefined>;
  /** In a spread, whether the first picture stands alone, as a cover does. @default false */
  coverAlone?: Live<boolean | undefined>;
  /** Has `single` pages read in parts, in the order of reading, each as large as fits. */
  panes?: Live<MediaViewerPanes | undefined>;
  /** How wide a strip is against its column, 0.5 to 4. @default 1 */
  defaultScale?: number;
  scale?: () => number | undefined;
  onScaleChange?: (scale: number) => void;
  /**
   * How far a press at a side scrolls a strip, as a share of the view: 0.5 for half a screen. Where
   * it is given, Page Up, Page Down and Space go as far. @default 0.85
   */
  stripStep?: Live<number | undefined>;
  /**
   * Has a strip go on by itself, at so many pixels a second. It waits while the reader touches it,
   * has a menu or the grid open, and stops at the end.
   */
  stripSpeed?: Live<number | undefined>;
  /** Has the strip and the slideshow wait for as long. */
  paused?: Live<boolean | undefined>;
  /** Whether the grid of all pictures shows. */
  defaultOverview?: boolean;
  overview?: () => boolean | undefined;
  onOverviewChange?: (overview: boolean) => void;
  /** How many pictures or spreads on either side are loaded ahead; 0 for none. @default 1 */
  preload?: Live<number | undefined>;
  /** Whether it goes on by itself. */
  defaultPlaying?: boolean;
  playing?: () => boolean | undefined;
  onPlayingChange?: (playing: boolean) => void;
  /** How long a picture shows then, in milliseconds. @default 5000 */
  interval?: Live<number | undefined>;
  /** Whether what lies over the pictures shows. @default true */
  defaultChrome?: boolean;
  chrome?: () => boolean | undefined;
  onChromeChange?: (chrome: boolean) => void;
  /**
   * Has that go by itself: so many milliseconds after the last move or key, and while a picture is
   * larger. It comes back with the mouse, a key or a press.
   */
  chromeDelay?: Live<number | undefined>;
  /** The pictures that stand alone in a spread, by their IDs: those after them pair anew. */
  apart?: Live<readonly string[] | undefined>;
  /** Where the reader begins: over `defaultAt`. */
  defaultPlace?: ViewerPlace;
  /** Called with the place as the reader comes to rest at another. */
  onPlaceChange?: (place: ViewerPlaceNow) => void;
  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  tapSides?: Live<boolean | undefined>;
  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true` takes
   * it over.
   */
  onTap?: (x: number, y: number) => boolean | undefined;
  /**
   * Has a press answered at once: a second one right after it is a press of its own, and makes
   * nothing larger. For who goes on by pressing.
   */
  quickTap?: Live<boolean | undefined>;
  /** The picture became larger than its place, or fits it again. */
  onLargeChange?: (large: boolean) => void;
  /** It was pulled away, closed by its button or by Escape, and is back where it came from. */
  onClose?: () => void;
  /** A turn past the last picture (1), or before the first (-1): another chapter. */
  onPastEnd?: (way: 1 | -1) => void;
  /** The element a picture was opened from, which it comes out of and goes back into. */
  origin?: (item: MediaViewerItem, index: number) => unknown;
  /** What it is, for a screen reader. */
  label?: Live<string | undefined>;
}

export interface MediaViewerController extends Controller<MediaViewerState> {
  /** For a runtime to call with the root once that is on the page. Gives back the way to stop. */
  observe(root: unknown): () => void;
  /** Another value each time the pictures on the page are others. */
  getRevision(): string;
  /** For a runtime to call once those are on the page, before the paint. */
  rendered(): void;
  getAt(): number;
  isPlaying(): boolean;
  isStrip(): boolean;
  /** Goes to a picture, and to a part or a share of it. */
  goTo(at: number, place?: Pick<ViewerPlace, "pane" | "share">): void;
  getPlace(): ViewerPlaceNow | undefined;
  /** What scrolls a strip. */
  getScroller(): HTMLElement | undefined;
  isChrome(): boolean;
  setChrome(chrome: boolean): void;
  /** What lies behind the picture: the one before, and over it the one looked at now. */
  getGrounds(): readonly ViewerPage[];
  getGroundProps(page: ViewerPage): WeiDOMProps;
  /** Whether there is more than one. */
  hasCount(): boolean;
  /** Which part of the picture is read, from 0, and of how many. */
  getPane(): number;
  getPanes(): number;
  /** One on or back, as a finger does it. */
  turn(by: 1 | -1): void;
  setPlaying(playing: boolean): void;
  /** Back to where it was opened from, and `onClose`. */
  close(): void;
  /** To a size about the middle: 1 fits it in. */
  zoomTo(size: number): void;
  getSheets(): readonly ViewerSheet[];
  /** The pictures of a strip that have their own place now. */
  getPages(): readonly ViewerPage[];
  /** The small pictures of the rail near its view: all others have their room in it. */
  getThumbs(): readonly ViewerPage[];
  getRailProps(): WeiDOMProps;
  /** The picture looked at, alone in a list: none of an empty viewer. */
  getCurrent(): readonly ViewerPage[];
  isFailed(page: ViewerPage): boolean;
  /** Another value each time it is to go on by itself otherwise. */
  getPacing(): string;
  setPacing(): void;
  isOverview(): boolean;
  setOverview(overview: boolean): void;
  /** For a runtime to call with the grid of all pictures while that shows. */
  observeOverview(grid: unknown): () => void;
  /** The pictures of the grid near its view. */
  getCells(): readonly ViewerPage[];
  /** What the button of a cell says. */
  getCellNumber(page: ViewerPage): string;
  /** The button that shows the grid. */
  getPagesProps(): WeiDOMProps;
  getOverviewProps(): WeiDOMProps;
  getCellsProps(): WeiDOMProps;
  getCellProps(page: ViewerPage): WeiDOMProps;
  /** What a strip widens. */
  getColumnProps(): WeiDOMProps;
  getCountText(): string;
  /** Whether there is one that way. */
  canTurn(by: 1 | -1): boolean;
  getRootProps(): WeiDOMProps;
  getBackdropProps(): WeiDOMProps;
  getStageProps(): WeiDOMProps;
  getTrackProps(): WeiDOMProps;
  getSlideProps(sheet: ViewerSheet): WeiDOMProps;
  getZoomProps(sheet: ViewerSheet): WeiDOMProps;
  /** The place of a picture, which has its shape before it is there. */
  getFrameProps(page: ViewerPage): WeiDOMProps;
  getPictureProps(page: ViewerPage): WeiDOMProps;
  getRetryProps(page: ViewerPage): WeiDOMProps;
  /** The room of the pictures of a strip before those on the page, or after them. */
  getSpaceProps(side: "before" | "after"): WeiDOMProps;
  getCloseProps(): WeiDOMProps;
  getPreviousProps(): WeiDOMProps;
  getNextProps(): WeiDOMProps;
  getPlayProps(): WeiDOMProps;
  getThumbProps(page: ViewerPage): WeiDOMProps;
  getScrubProps(): WeiDOMProps;
}

const COMPONENT = "media-viewer";
const part = (name: string) => partSelector(COMPONENT, name);
const MOST = 5;
/** How much of the next part of a page shows beside one, as a share of the page. */
const JOIN = 0.04;
/** What a double tap makes of it. */
const TWICE = 2.5;
/** The room between two slides, in pixels. */
const GAP = 32;
/** How far a finger goes before its way says what it does. */
const START = 8;
/** The time a flick is followed for after the finger is gone, in milliseconds. */
const GLIDE = 220;
/** A press waits so long for a second one. */
const SECOND = 280;
/** The shape of a picture nobody has told of yet. */
const SHAPE = 2 / 3;
/** The rail's pictures on either side; the pictures of a strip on either side, and its step. */
const THUMBS = 12;
/** How far one small picture of the rail stands from the next, in pixels: the CSS has the same. */
const THUMB = 48;
const STRIP = 24;
const STEP = 12;
/** The share of a strip's height the picture that is read stands at. */
const LINE = 0.3;
/** The least a cell of the grid is wide, and how tall its row is, in pixels. */
const CELL = 112;
const ROW = 176;
/** How wide a strip gets at a double tap, and at most. */
const STRIP_TWICE = 2;
const STRIP_MOST = 4;
/** What is pressed itself, in or over the pictures. */
const OWN =
  "button, a[href], input, select, textarea, video[controls], audio[controls], [contenteditable], [role=button], [role=menu], [role=slider], [data-wui-layer]";
const TYPED =
  "input, select, textarea, [contenteditable], [role=menu], [role=slider], [data-wui-layer]";

interface Point {
  x: number;
  y: number;
}
const limit = (value: number, end: number) => clamp(value, -end, end);
/** Beyond its end it follows a third of the way. */
const rubber = (value: number, end: number) =>
  Math.abs(value) <= end ? value : Math.sign(value) * (end + (Math.abs(value) - end) / 3);

const startAt = ({ defaultPlace, defaultAt, items }: MediaViewerOptions) => {
  const at = defaultPlace
    ? (live(items) ?? []).findIndex(({ id }) => id === defaultPlace.item)
    : -1;
  return at >= 0 ? at : (defaultAt ?? 0);
};

export function createMediaViewerController(options: MediaViewerOptions): MediaViewerController {
  const text = localized(mediaViewerStrings, options);
  const store = createStore<MediaViewerState>({
    at: startAt(options),
    playing: options.defaultPlaying ?? false,
    chrome: options.defaultChrome ?? true,
    panes: 1,
    large: false,
    scrub: undefined,
    pane: 0,
    scale: options.defaultScale ?? 1,
    overview: options.defaultOverview ?? false,
    cells: { from: 0, to: 24, columns: 4 },
    rail: undefined,
    shown: [],
    known: 0,
  });
  const getItems = () => live(options.items) ?? [];
  const getLayout = () => live(options.layout) ?? "single";
  const isStrip = () => getLayout() === "strip";
  const isRtl = () => live(options.rtl) ?? false;
  const getAt = () =>
    clamp(options.at?.() ?? store.getState().at, 0, Math.max(0, getItems().length - 1));
  const isPlaying = () => options.playing?.() ?? store.getState().playing;
  const getPreload = () => Math.max(0, live(options.preload) ?? 1);

  /** The shape of each picture as it turned out, and those that did not come. */
  const shapes = new Map<string, number>();
  const failed = new Set<string>();
  let lastShape = SHAPE;
  const ratioOf = (item: MediaViewerItem) => shapes.get(item.id) ?? item.ratio ?? lastShape;
  /** Where the picture that is read stood before others took another shape. */
  let held: { index: number; top: number } | undefined;
  let stripWidth = 0;
  const learnt = (news?: () => void) => {
    const frame = isStrip() && !sent ? frameAt(getAt()) : undefined;
    if (frame && !held) held = { index: getAt(), top: frame.getBoundingClientRect().top };
    news?.();
    updateStore(store, { known: store.getState().known + 1 });
  };

  /* Which pictures are seen at once. */
  let paired: { of: readonly unknown[]; sheets: readonly (readonly number[])[] } | undefined;
  const pairs = (): readonly (readonly number[])[] | undefined => {
    if (getLayout() !== "spread") return undefined;
    const items = getItems();
    const alone = live(options.coverAlone) ?? false;
    const apart = live(options.apart);
    const of = [items, alone, store.getState().known, apart];
    const single = new Set(apart);
    if (paired?.of.every((each, at) => each === of[at])) return paired.sheets;
    const sheets: number[][] = [];
    // A wide picture is a spread already.
    const wide = (index: number) => {
      const item = items[index];
      return (
        item === undefined || single.has(item.id) || (shapes.get(item.id) ?? item.ratio ?? 0) > 1
      );
    };
    for (let index = 0; index < items.length; index += 1) {
      const both =
        !(alone && index === 0) && !wide(index) && index + 1 < items.length && !wide(index + 1);
      sheets.push(both ? [index, index + 1] : [index]);
      if (both) index += 1;
    }
    paired = { of, sheets };
    return sheets;
  };
  const sheetCount = () => pairs()?.length ?? getItems().length;
  const sheetOf = (at: number) => {
    const sheets = pairs();
    if (!sheets) return at;
    let low = 0;
    let high = sheets.length;
    while (high - low > 1) {
      const middle = (low + high) >>> 1;
      if ((sheets[middle]?.[0] ?? 0) > at) high = middle;
      else low = middle;
    }
    return low;
  };
  const pagesOf = (sheet: number): readonly number[] => pairs()?.[sheet] ?? [sheet];
  const pageAt = (index: number, near: boolean): ViewerPage | undefined => {
    const item = getItems()[index];
    return item && { key: item.id, item, index, near };
  };

  /* The page, once it is there. */
  let root: HTMLElement | undefined;
  const find = (name: string) => root?.querySelector<HTMLElement>(part(name)) ?? undefined;
  let size = 1;
  let x = 0;
  let y = 0;
  /** How far the row of slides is moved, and how far the picture is pulled down. */
  let along = 0;
  let down = 0;
  /** How far the picture can be moved at size 1 before its edge shows, from its measure. */
  let stage = { left: 0, top: 0, width: 0, height: 0, roomX: 0, roomY: 0, lift: 0 };
  let picture = { width: 0, height: 0 };
  const measure = () => {
    const box = find("stage")?.getBoundingClientRect();
    if (box) {
      const slide = root?.querySelector<HTMLElement>(part("slide"));
      const face = slide && root?.ownerDocument.defaultView?.getComputedStyle(slide);
      const side = (name: "Top" | "Bottom" | "Left" | "Right") =>
        Number.parseFloat(face?.[`padding${name}`] ?? "") || 0;
      stage = {
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        roomX: box.width - side("Left") - side("Right"),
        roomY: box.height - side("Top") - side("Bottom"),
        lift: (side("Top") - side("Bottom")) / 2,
      };
    }
    const frames = [...(looked()?.querySelectorAll<HTMLElement>(part("frame")) ?? [])];
    picture = {
      width: frames.reduce((sum, frame) => sum + frame.offsetWidth, 0) || stage.width,
      height: Math.max(0, ...frames.map((frame) => frame.offsetHeight)) || stage.height,
    };
  };
  const zoomOf = (sheet: number) =>
    root?.querySelector<HTMLElement>(`${part("slide")}[data-sheet="${sheet}"] ${part("zoom")}`) ??
    undefined;
  const looked = () => zoomOf(sheetOf(getAt()));
  /** How the picture stands at rest: all of it, or the part of it that is read. */
  let base = { size: 1, x: 0, y: 0 };
  const isLarge = () => size > base.size * 1.01;
  const ends = (at: number): Point => ({
    x: Math.max(0, (picture.width * at - stage.width) / 2, Math.abs(base.x)),
    y: Math.max(
      0,
      (picture.height * at - stage.height) / 2 + (at > 1.01 ? Math.abs(stage.lift) : 0),
      Math.abs(base.y),
    ),
  });

  /* A page read in parts: each of them is the same picture, larger and moved. */
  const paneCount = (index: number) => {
    const panes = getLayout() === "single" ? live(options.panes) : undefined;
    const item = getItems()[index];
    if (!panes || !item) return 1;
    if (panes === "halves") return ratioOf(item) > 1 ? 2 : 1;
    return panes === "rows" ? 2 : 4;
  };
  const fitOf = (index: number, pane: number) => {
    const item = getItems()[index];
    const count = paneCount(index);
    if (!item || count === 1 || stage.width === 0) return { size: 1, x: 0, y: 0 };
    const columns = live(options.panes) === "rows" ? 1 : 2;
    const rows = count / columns;
    const ratio = ratioOf(item);
    const width = Math.min(stage.roomX, stage.roomY * ratio);
    const height = width / ratio;
    // A little of the next part shows across the join.
    const across_ = columns === 1 ? 1 : 1 / columns + JOIN;
    const down_ = rows === 1 ? 1 : 1 / rows + JOIN;
    const by = Math.min(stage.width / (width * across_), stage.height / (height * down_));
    const middleOf = (index: number, count: number, share: number) =>
      count === 1 ? 0 : index === 0 ? share / 2 - 0.5 : 0.5 - share / 2;
    const across = pane % columns;
    const column = isRtl() ? columns - 1 - across : across;
    const row = Math.floor(pane / columns);
    return {
      size: by,
      x: -middleOf(column, columns, across_) * width * by,
      y: -middleOf(row, rows, down_) * height * by,
    };
  };
  /** The part that is read, and of which page: another page begins with its first. */
  let read = { at: startAt(options), pane: options.defaultPlace?.pane ?? 0 };
  const getPane = () => (read.at === getAt() ? Math.min(read.pane, paneCount(getAt()) - 1) : 0);
  const placed = (to: { size: number; x: number; y: number }) =>
    to.size === 1 && to.x === 0 && to.y === 0
      ? ""
      : `translate3d(${round(to.x)}px, ${round(to.y)}px, 0) scale(${to.size})`;
  /** The neighbours stand at the part a turn to them shows. */
  const dress = () => {
    if (getLayout() !== "single") return;
    const at = getAt();
    for (const index of [at - 1, at + 1]) {
      const zoom = zoomOf(index);
      if (!zoom) continue;
      glides(zoom, false);
      zoom.style.transform = placed(fitOf(index, index < at ? paneCount(index) - 1 : 0));
    }
  };
  const glides = (element: HTMLElement, glide: boolean) => {
    if (glide) element.setAttribute("data-glide", "");
    else element.removeAttribute("data-glide");
  };
  /** Which way the next slide is on the page. */
  const way = () => (isRtl() ? -1 : 1);
  const draw = (glide = false) => {
    const track = find("track");
    if (track) {
      glides(track, glide);
      const to = -sheetOf(getAt()) * way();
      track.style.transform = `translate3d(calc(${to} * (100% + ${GAP}px) + ${round(along)}px), 0, 0)`;
    }
    const zoom = looked();
    if (zoom) {
      glides(zoom, glide);
      const by = size * (1 - Math.min(0.3, down / 1400));
      zoom.style.transform = placed({ size: by, x, y: y + down });
    }
    const backdrop = find("backdrop");
    if (backdrop) backdrop.style.opacity = down > 0 ? `${Math.max(0, 1 - down / 420)}` : "";
    const large = isLarge();
    if (large !== store.getState().large) {
      updateStore(store, { large });
      options.onLargeChange?.(large);
      if (live(options.chromeDelay)) setChrome(!large);
    }
  };
  /** The slide that was last brought to rest. */
  let settled = -1;
  const rest = () => {
    settled = sheetOf(getAt());
    base = fitOf(getAt(), getPane());
    ({ size, x, y } = base);
    along = down = 0;
  };
  const toRest = () => {
    rest();
    draw(true);
  };
  /** To a size, about a point of the window that stays where it is. */
  const grow = (to: number, point: Point, glide: boolean) => {
    const from = {
      x: point.x - stage.left - stage.width / 2,
      y: point.y - stage.top - stage.height / 2 - stage.lift,
    };
    const end = ends(to);
    x = limit(from.x - ((from.x - x) * to) / size, end.x);
    y = limit(from.y - ((from.y - y) * to) / size, end.y);
    size = to;
    draw(glide);
  };
  const middle = (): Point => ({
    x: stage.left + stage.width / 2,
    y: stage.top + stage.height / 2 + stage.lift,
  });

  /* What lies over the pictures. */
  const isChrome = () => options.chrome?.() ?? store.getState().chrome;
  const setChrome = (chrome: boolean) => {
    if (chrome === isChrome()) return;
    if (options.chrome?.() === undefined) updateStore(store, { chrome });
    options.onChromeChange?.(chrome);
    if (chrome) stir(false);
  };
  let hiding: ReturnType<typeof setTimeout> | undefined;
  /** The reader did something: the bars come back for it (`shows`), and go a while after. */
  const stir = (shows: boolean) => {
    clearTimeout(hiding);
    const delay = live(options.chromeDelay);
    if (!delay || !root) return;
    if (shows && !isChrome()) setChrome(true);
    hiding = setTimeout(() => {
      const document = root?.ownerDocument;
      const active = document?.activeElement;
      // Not from under the focus or the mouse of who uses them, nor from under a menu of theirs.
      const used =
        root?.querySelector(".wui-media-viewer__bar:is(:hover, :focus-within)") ??
        (active &&
          root &&
          active.closest("[data-wui-layer], [role=menu]")?.contains(root) === false);
      if (used) stir(false);
      else setChrome(false);
    }, delay);
  };

  /* The slideshow: a picture shows for its time only while somebody can see it at rest. */
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wind = () => {
    clearTimeout(timer);
    if (
      !root ||
      !isPlaying() ||
      root.ownerDocument.hidden ||
      live(options.paused) ||
      isLarge() ||
      fingers.size > 0
    )
      return;
    timer = setTimeout(
      () => {
        if (canTurn(1)) turn(1);
        else setPlaying(false);
      },
      Math.max(500, live(options.interval) ?? 5000),
    );
  };
  const setPlaying = (playing: boolean) => {
    if (playing === isPlaying()) return;
    if (options.playing?.() === undefined) updateStore(store, { playing });
    options.onPlayingChange?.(playing);
    wind();
  };

  /* Turning. */
  /** Whether the strip is to be scrolled to its picture: it was not a scroll that led there. */
  let sent = true;
  const goTo = (to: number, scrolled = false, to_ = 0, share_?: number) => {
    const at = clamp(Math.round(to), 0, Math.max(0, getItems().length - 1));
    if (at === getAt()) {
      read = { at, pane: to_ };
      if (isStrip()) {
        if (scrolled) return;
        share = clamp(share_ ?? 0, 0, 1);
        toPicture(share_ !== undefined);
        standStrip();
        return;
      }
      toRest();
      tell();
      return;
    }
    if (!scrolled) {
      sent = true;
      sentShare = share_ !== undefined;
      share = clamp(share_ ?? 0, 0, 1);
    }
    const before = sheetOf(getAt());
    const next = sheetOf(at);
    const left = getAt();
    read = { at, pane: to_ };
    stripAt = at;
    if (options.at?.() === undefined) updateStore(store, { at });
    options.onAtChange?.(at);
    if (next !== before && getAt() !== left) {
      // The one that is left stands at the part a turn back shows.
      const zoom = zoomOf(before);
      if (zoom) {
        glides(zoom, true);
        zoom.style.transform = placed(fitOf(left, at > left ? paneCount(left) - 1 : 0));
      }
      rest();
    }
    // An owner that holds it says so with the next render: told then.
    if (!isStrip() && getAt() === at) tell();
    near = Math.abs(next - before) <= 1;
    draw(near);
    wind();
  };
  /** Whether the last turn was to a neighbour: the row glides there, and does not fly past others. */
  let near = false;
  const canTurn = (by: 1 | -1) => {
    const pane = getPane() + by;
    if (pane >= 0 && pane < paneCount(getAt())) return true;
    const to = sheetOf(getAt()) + by;
    return to >= 0 && to < sheetCount();
  };
  const turn = (by: 1 | -1) => {
    if (canTurn(by)) {
      const pane = getPane() + by;
      if (pane >= 0 && pane < paneCount(getAt())) {
        goTo(getAt(), false, pane);
        wind();
        return;
      }
      const to = pagesOf(sheetOf(getAt()) + by)[0] ?? 0;
      goTo(to, false, by === 1 ? 0 : paneCount(to) - 1);
      return;
    }
    along = 0;
    draw(true);
    options.onPastEnd?.(by);
  };

  /* The picture as its own ground, blurred: the one before stays until the next has come over it. */
  let grounds: readonly ViewerPage[] = [];
  const getGrounds = () => {
    const page = pageAt(getAt(), true);
    if (page && grounds.at(-1)?.key !== page.key)
      grounds = [...grounds.filter(({ key }) => key !== page.key).slice(-1), page];
    return grounds;
  };

  /* Out of the picture it was opened from, and back. */
  const originOf = (): HTMLElement | undefined => {
    const at = getAt();
    const item = getItems()[at];
    const from = item && (options.origin?.(item, at) as HTMLElement | null | undefined);
    return from ? (imagePart(from, "picture") ?? from) : undefined;
  };
  const isCalm = () => !root || !allowsMotion(root);
  /** The picture between its place and that of `from`. */
  const flight = (frame: HTMLElement, from: HTMLElement): Keyframe | undefined => {
    const a = from.getBoundingClientRect();
    const b = frame.getBoundingClientRect();
    const view = from.ownerDocument.documentElement;
    if (a.width === 0 || b.width === 0 || a.bottom < 0 || a.top > view.clientHeight)
      return undefined;
    // As large as it takes to cover the small one; what reaches over that is cut off.
    const by = Math.max(a.width / b.width, a.height / b.height);
    const across = Math.max(0, (b.width - a.width / by) / 2);
    const over = Math.max(0, (b.height - a.height / by) / 2);
    const moved = {
      x: a.left + a.width / 2 - (b.left + b.width / 2),
      y: a.top + a.height / 2 - (b.top + b.height / 2),
    };
    return {
      transform: `translate(${round(moved.x)}px, ${round(moved.y)}px) scale(${by})`,
      clipPath: `inset(${round(over)}px ${round(across)}px)`,
    };
  };
  const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  const arrive = () => {
    const from = originOf();
    const frame = root?.querySelector<HTMLElement>(`${part("frame")}[data-index="${getAt()}"]`);
    if (!from || !frame?.animate || isCalm()) return;
    const start = flight(frame, from);
    if (!start) return;
    from.style.visibility = "hidden";
    const seen = () => from.style.removeProperty("visibility");
    frame
      .animate([start, { transform: "none", clipPath: "inset(0px 0px)" }], {
        duration: 320,
        easing: EASE,
      })
      .finished.then(seen, seen);
    find("backdrop")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  };
  let leaving = false;
  const close = () => {
    if (leaving) return;
    const done = () => {
      leaving = false;
      options.onClose?.();
    };
    const from = originOf();
    const frame = root?.querySelector<HTMLElement>(`${part("frame")}[data-index="${getAt()}"]`);
    if (!frame?.animate || isCalm() || !options.onClose) {
      done();
      return;
    }
    leaving = true;
    clearTimeout(timer);
    root?.setAttribute("data-leaving", "");
    const zoom = looked();
    const seen = zoom?.getBoundingClientRect();
    const drawn = zoom?.style.transform;
    // Measured at rest, and played from where the finger left it.
    if (zoom) {
      glides(zoom, false);
      zoom.style.transform = "";
    }
    const end = from && flight(frame, from);
    const box = zoom?.getBoundingClientRect();
    const start: Keyframe =
      seen && box && box.width > 0
        ? {
            transform: `translate(${round(seen.left + seen.width / 2 - box.left - box.width / 2)}px, ${round(seen.top + seen.height / 2 - box.top - box.height / 2)}px) scale(${seen.width / box.width})`,
            clipPath: "inset(0px 0px)",
            opacity: 1,
          }
        : { transform: drawn || "none", opacity: 1 };
    const last: Keyframe = end
      ? { ...end, opacity: 1 }
      : { ...start, transform: `${start.transform} scale(0.9)`, opacity: 0 };
    if (end && from) from.style.visibility = "hidden";
    const backdrop = find("backdrop");
    backdrop?.animate([{ opacity: backdrop.style.opacity || 1 }, { opacity: 0 }], {
      duration: 220,
      fill: "forwards",
    });
    const gone = () => {
      from?.style.removeProperty("visibility");
      done();
    };
    frame
      .animate([start, last], { duration: end ? 280 : 180, easing: EASE, fill: "forwards" })
      .finished.then(gone, gone);
  };

  /* Fingers. */
  const fingers = new Map<number, Point>();
  let does: "along" | "down" | "move" | "pinch" | "none" | undefined;
  let from = { x: 0, y: 0, left: 0, top: 0, along: 0, size: 1, far: 1 };
  let last = { x: 0, y: 0, at: 0 };
  let speed: Point = { x: 0, y: 0 };
  let pressed = Number.NEGATIVE_INFINITY;
  let wait: ReturnType<typeof setTimeout> | undefined;

  const both = () => {
    const [a = last, b = last] = [...fingers.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      far: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  };
  /** A finger that lands on what still glides holds it there. */
  const hold = () => {
    const view = root?.ownerDocument.defaultView;
    const Matrix = view?.DOMMatrixReadOnly;
    const zoom = looked();
    const track = find("track");
    if (!view || !Matrix) return;
    if (zoom?.hasAttribute("data-glide")) {
      const now = new Matrix(view.getComputedStyle(zoom).transform);
      x = now.m41;
      y = now.m42;
      size = now.a || 1;
    }
    if (track?.hasAttribute("data-glide")) {
      const now = new Matrix(view.getComputedStyle(track).transform).m41;
      along = now + sheetOf(getAt()) * way() * (stage.width + GAP);
      if (Math.abs(along) < 1) along = 0;
    }
    draw();
  };
  const begin = (at: number) => {
    speed = { x: 0, y: 0 };
    if (fingers.size > 1) {
      const now = both();
      from = { x: now.x, y: now.y, left: x, top: y, along: 0, size, far: now.far };
      along = down = 0;
      does = "pinch";
      return;
    }
    const [finger = last] = [...fingers.values()];
    from = { x: finger.x, y: finger.y, left: x, top: y, along, size, far: 1 };
    last = { x: finger.x, y: finger.y, at };
    does = along === 0 ? undefined : "along";
  };
  const isOwn = (target: EventTarget | null) => {
    const own = (target as Element | null)?.closest?.(OWN);
    return !!own && root?.contains(own) === true;
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0 || isOwn(event.target) || fingers.size > 1 || leaving) return;
    if (isStrip()) {
      last = { x: event.clientX, y: event.clientY, at: event.timeStamp };
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size === 2) {
        const now = both();
        from = { x: now.x, y: now.y, left: 0, top: 0, along: 0, size: getScale(), far: now.far };
        does = "pinch";
      } else does = undefined;
      return;
    }
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    if (fingers.size === 0) {
      measure();
      hold();
    }
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    begin(event.timeStamp);
    clearTimeout(timer);
  };
  const onMove = (event: PointerEvent) => {
    if (!fingers.has(event.pointerId)) return;
    const finger = { x: event.clientX, y: event.clientY };
    fingers.set(event.pointerId, finger);
    if (isStrip()) {
      if (does !== "pinch" || fingers.size < 2) return;
      const now = both();
      wideTo = clamp((from.size * now.far) / from.far, 0.5, STRIP_MOST);
      stretch(from, now, wideTo / from.size);
      return;
    }
    if (does === "pinch") {
      if (fingers.size < 2) return;
      const now = both();
      const least = base.size;
      const most = least * MOST;
      const wanted = (from.size * now.far) / from.far;
      size = wanted;
      if (wanted < least) size = least - (least - wanted) / 2;
      else if (wanted > most) size = most + (wanted - most) / 4;
      const center = middle();
      const by = size / from.size;
      x = now.x - center.x - (from.x - center.x - from.left) * by;
      y = now.y - center.y - (from.y - center.y - from.top) * by;
      draw();
      return;
    }
    const across = finger.x - from.x;
    const over = finger.y - from.y;
    const time = Math.max(1, event.timeStamp - last.at);
    speed = {
      x: ((finger.x - last.x) / time) * 0.6 + speed.x * 0.4,
      y: ((finger.y - last.y) / time) * 0.6 + speed.y * 0.4,
    };
    last = { ...finger, at: event.timeStamp };
    if (does === undefined) {
      if (Math.hypot(across, over) < START) return;
      if (isLarge()) does = "move";
      else if (Math.abs(across) > Math.abs(over)) does = "along";
      else does = over > 0 && options.onClose ? "down" : "none";
    }
    if (does === "move") {
      const end = ends(size);
      x = rubber(from.left + across, end.x);
      y = rubber(from.top + over, end.y);
    } else if (does === "along") {
      const by = (across < 0 ? way() : -way()) as 1 | -1;
      along = from.along + (canTurn(by) ? across : across / 3);
    } else if (does === "down") {
      down = Math.max(0, over);
      x = base.x + across / 2;
    } else return;
    draw();
  };
  /** One press, or the second of two. */
  const press = (event: PointerEvent, twice: (point: Point) => void) => {
    clearTimeout(wait);
    const point = { x: event.clientX, y: event.clientY };
    if (live(options.quickTap)) {
      tap(point);
      return;
    }
    if (event.timeStamp - pressed < SECOND) {
      pressed = Number.NEGATIVE_INFINITY;
      twice(point);
    } else {
      pressed = event.timeStamp;
      wait = setTimeout(() => tap(point), SECOND);
    }
  };
  const tap = (point: Point) => {
    const at = {
      x: stage.width > 0 ? (point.x - stage.left) / stage.width : 0.5,
      y: stage.height > 0 ? (point.y - stage.top) / stage.height : 0.5,
    };
    if (options.onTap?.(at.x, at.y) === true) return;
    if (live(options.tapSides) && !isLarge() && (at.x < 0.28 || at.x > 0.72)) {
      const by = (at.x > 0.5 ? way() : -way()) as 1 | -1;
      if (isStrip()) stepStrip(by);
      else turn(by);
      return;
    }
    setChrome(!isChrome());
  };
  /** Goes on in a strip by a share of the view. */
  const stepStrip = (by: 1 | -1) => {
    const strip = find("stage");
    if (!strip) return;
    const { scrollTop, scrollHeight, clientHeight } = strip;
    if (by > 0 ? scrollTop + clientHeight >= scrollHeight - 2 : scrollTop <= 1) {
      options.onPastEnd?.(by);
      return;
    }
    strip.scrollBy({
      top: by * (live(options.stripStep) ?? 0.85) * clientHeight,
      behavior: isCalm() ? "auto" : "smooth",
    });
  };
  const isStep = ({ key, target }: WeiUIEvent) =>
    key === "PageDown" ||
    key === "PageUp" ||
    (key === " " && !(target as Element | null)?.closest?.("button, a[href]"));
  const onUp = (event: PointerEvent) => {
    const cancelled = event.type === "pointercancel";
    if (isStrip()) {
      if (!fingers.has(event.pointerId)) return;
      const now = both();
      fingers.delete(event.pointerId);
      if (does === "pinch") {
        if (fingers.size === 1) widen(wideTo, from, now, false);
        return;
      }
      const still = Math.hypot(event.clientX - last.x, event.clientY - last.y) < START;
      if (cancelled || !still || event.button !== 0 || isOwn(event.target)) return;
      measure();
      press(event, (point) => widen(getScale() > 1.01 ? 1 : STRIP_TWICE, point, point, true));
      return;
    }
    if (!fingers.delete(event.pointerId)) return;
    if (does === "pinch") {
      if (isLarge()) {
        size = Math.min(size, base.size * MOST);
        const end = ends(size);
        x = limit(x, end.x);
        y = limit(y, end.y);
        draw(true);
      } else toRest();
      // The finger that is left goes on by moving it.
      if (fingers.size > 0) {
        begin(event.timeStamp);
        does = isLarge() ? "move" : "none";
      }
    } else if (does === "move") {
      const end = ends(size);
      x = limit(x + (cancelled ? 0 : speed.x * GLIDE), end.x);
      y = limit(y + (cancelled ? 0 : speed.y * GLIDE), end.y);
      draw(true);
    } else if (does === "along") {
      const flicked = Math.abs(speed.x) > 0.45 && speed.x * along > 0;
      const far = Math.abs(along) > stage.width * 0.22;
      if (!cancelled && (far || flicked)) turn((along < 0 ? way() : -way()) as 1 | -1);
      else {
        along = 0;
        draw(true);
      }
    } else if (does === "down") {
      if (!cancelled && (down > 130 || speed.y > 0.6)) close();
      else toRest();
    } else if (does === undefined && !cancelled) {
      press(event, (point) => {
        if (isLarge()) toRest();
        else grow(base.size * TWICE, point, true);
      });
    }
    wind();
  };
  const onWheel = (event: WheelEvent) => {
    // A strip scrolls by the wheel: with Ctrl, or two fingers on a touch pad, it widens.
    if (isOwn(event.target) || (isStrip() && !event.ctrlKey)) return;
    event.preventDefault();
    if (fingers.size > 0) return;
    if (isStrip()) {
      const point = { x: event.clientX, y: event.clientY };
      widen(getScale() * Math.exp(-event.deltaY * 0.012), point, point, false);
      return;
    }
    if (stage.width === 0 || !isLarge()) measure();
    // Two fingers on a touch pad come as small steps with Ctrl.
    const by = Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.0022));
    const to = size * by;
    if (to <= base.size * 1.01) {
      rest();
      draw();
    } else grow(Math.min(to, base.size * MOST), { x: event.clientX, y: event.clientY }, false);
    wind();
  };

  /* How wide a strip is. Two fingers stretch what is there, and the pages are laid out anew as they
     are gone: the point between them is still between them. */
  const getScale = () => clamp(options.scale?.() ?? store.getState().scale, 0.5, STRIP_MOST);
  let wideTo = 1;
  const stretch = (at: Point, now: Point, by: number) => {
    const column = find("column");
    if (!column) return;
    if (!column.style.transform) {
      const box = column.getBoundingClientRect();
      column.style.transformOrigin = `${at.x - box.left}px ${at.y - box.top}px`;
    }
    column.style.transform = `translate3d(${round(now.x - at.x)}px, ${round(now.y - at.y)}px, 0) scale(${by})`;
  };
  /** To a width: what stood at `at` stands at `now`. */
  const widen = (wanted: number, at: Point, now: Point, glide: boolean) => {
    const strip = find("stage");
    const column = find("column");
    if (!strip || !column) return;
    drift.stop();
    column.style.transform = "";
    const scale = clamp(round(wanted * 100) / 100, 0.5, STRIP_MOST);
    const old = column.getBoundingClientRect();
    if (scale !== getScale()) {
      if (options.scale?.() === undefined) updateStore(store, { scale });
      options.onScaleChange?.(scale);
    }
    column.style.setProperty("--wui-media-viewer-scale", `${getScale()}`);
    const box = column.getBoundingClientRect();
    const by = old.width > 0 ? box.width / old.width : 1;
    strip.scrollTop += box.top + (at.y - old.top) * by - now.y;
    strip.scrollLeft += box.left + (at.x - old.left) * by - now.x;
    sent = false;
    if (!glide || by === 1 || isCalm() || !column.animate) return;
    column.style.transformOrigin = `${(at.x - old.left) * by}px ${(at.y - old.top) * by}px`;
    column.animate([{ transform: `scale(${1 / by})` }, { transform: "none" }], {
      duration: 240,
      easing: EASE,
    });
  };

  const drift = createDrift({
    root: () => root,
    box: () => find("stage"),
    moved: () => find("column"),
    isPaused: () => (live(options.paused) ?? false) || isOverview() || leaving,
    getSpeed: () => (isStrip() && !isCalm() ? live(options.stripSpeed) || undefined : undefined),
    getDelay: () => {
      const speed = isStrip() && isCalm() ? live(options.stripSpeed) : undefined;
      return speed
        ? ((stage.height || 800) * (live(options.stripStep) ?? 0.85) * 1000) / speed
        : undefined;
    },
    step: () => stepStrip(1),
    begins: () => {
      putAt = undefined;
      seek();
      standStrip();
    },
    isComing: () => {
      const strip = find("stage");
      return isCalm() && !!strip && strip.scrollTop + strip.clientHeight < strip.scrollHeight - 2;
    },
    ended: () => options.onPastEnd?.(1),
  });

  /* The grid of all pictures: rows of one height, of which only those near its view are there. */
  let grid: HTMLElement | undefined;
  /** The cell the arrow keys are at. */
  let cell: number | undefined;
  const isOverview = () => options.overview?.() ?? store.getState().overview;
  const setOverview = (overview: boolean) => {
    if (overview === isOverview()) return;
    cell = undefined;
    if (options.overview?.() === undefined) updateStore(store, { overview });
    options.onOverviewChange?.(overview);
    if (!overview) root?.focus({ preventScroll: true });
  };
  const lookAtCells = () => {
    if (!grid) return;
    const { columns } = store.getState().cells;
    const first = Math.max(0, Math.floor(grid.scrollTop / ROW) - 1);
    const rows = Math.ceil((grid.clientHeight || 800) / ROW) + 3;
    const from = first * columns;
    const to = Math.min(getItems().length, from + rows * columns);
    const { cells } = store.getState();
    if (cells.from !== from || cells.to !== to)
      updateStore(store, { cells: { from, to, columns } });
  };
  const showCell = (index: number) => {
    if (!grid) return;
    const top = Math.floor(index / store.getState().cells.columns) * ROW;
    if (top < grid.scrollTop || top + ROW > grid.scrollTop + grid.clientHeight)
      grid.scrollTop = top - Math.max(0, (grid.clientHeight - ROW) / 2);
    lookAtCells();
  };
  const onCellKey = (event: WeiUIEvent) => {
    const { columns } = store.getState().cells;
    const moves: Partial<Record<string, number>> = {
      ArrowRight: way(),
      ArrowLeft: -way(),
      ArrowDown: columns,
      ArrowUp: -columns,
    };
    const by = moves[event.key ?? ""];
    if (by === undefined && event.key !== "Home" && event.key !== "End") return;
    prevent(event);
    const end = getItems().length - 1;
    if (by === undefined) cell = event.key === "Home" ? 0 : end;
    else cell = clamp((cell ?? getAt()) + by, 0, end);
    showCell(cell);
    const view = grid?.ownerDocument.defaultView;
    view?.requestAnimationFrame(() =>
      grid
        ?.querySelector<HTMLElement>(`${part("cell")}[data-index="${cell}"]`)
        ?.focus({ preventScroll: true }),
    );
  };

  /*
   * The rail: it scrolls as the browser has it, through all pictures, of which those near its view
   * are on the page. A place in it is counted from the left, whatever way the pictures are read.
   */
  let rail: HTMLElement | undefined;
  let railWidth = 0;
  let railed = -1;
  const placeIn = (index: number) => (isRtl() ? getItems().length - 1 - index : index);
  const lookAtRail = () => {
    if (!rail) return;
    const middle = Math.round(rail.scrollLeft / THUMB);
    const reach = Math.ceil(railWidth / THUMB / 2) + 6;
    // By steps, so that not every small picture that goes by is a render.
    const from = Math.max(0, Math.floor((middle - reach) / 6) * 6);
    const to = Math.min(getItems().length, Math.ceil((middle + reach + 1) / 6) * 6);
    const now = store.getState().rail;
    if (now?.from !== from || now.to !== to) updateStore(store, { rail: { from, to } });
  };
  /** Brings the picture looked at to the middle of the rail. */
  const centre = () => {
    const place = placeIn(getAt());
    if (!rail || railed === place) return;
    const near = railed >= 0 && Math.abs(place - railed) <= THUMBS;
    railed = place;
    const left = place * THUMB;
    if (near && !isCalm() && rail.scrollTo) rail.scrollTo({ left, behavior: "smooth" });
    else rail.scrollLeft = left;
    lookAtRail();
  };
  /** The rail, and what lies over the pictures, may come and go: heard of as they are there. */
  const attend = (signal: AbortSignal, sizes: ResizeObserver | undefined) => {
    for (const bar of root?.querySelectorAll(".wui-media-viewer__bar") ?? []) sizes?.observe(bar);
    const element = find("rail");
    if (element === rail) return;
    rail = element;
    railed = -1;
    if (!rail) return;
    railWidth = rail.clientWidth;
    sizes?.observe(rail);
    rail.addEventListener("scroll", lookAtRail, { signal, passive: true });
    rail.addEventListener(
      "wheel",
      (event) => {
        const line = event.currentTarget as HTMLElement;
        if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        event.preventDefault();
        line.scrollLeft += event.deltaY * (event.deltaMode === 0 ? 1 : 16);
      },
      { signal, passive: false },
    );
    centre();
  };
  let watching: (() => void) | undefined;
  /** How much of the room the bars take, whatever stands in them: `framed` keeps that free. */
  const fitBars = () => {
    const view = root?.ownerDocument.defaultView;
    if (!root || !view) return;
    for (const [name, side, fade] of [
      ["top", "head", "paddingBottom"],
      ["bottom", "foot", "paddingTop"],
    ] as const) {
      const bar = root.querySelector<HTMLElement>(`.wui-media-viewer__bar--${name}`);
      if (!bar) continue;
      // Its fade reaches over the picture; its content does not.
      const height = bar.offsetHeight - (Number.parseFloat(view.getComputedStyle(bar)[fade]) || 0);
      const room = Math.min(Math.max(0, height) + 8, root.clientHeight * 0.45);
      root.style.setProperty(`--wui-media-viewer-${side}`, `${Math.round(room)}px`);
    }
    if (rail) railWidth = rail.clientWidth;
  };

  /* Where the reader is, told as they come to rest. */
  const getPlace = (): ViewerPlaceNow | undefined => {
    const index = getAt();
    const item = getItems()[index];
    return (
      item && {
        item: item.id,
        index,
        pane: getPane(),
        panes: paneCount(index),
        share: isStrip() ? Math.round(share * 1e4) / 1e4 : 0,
      }
    );
  };
  let toldPlace = "";
  const tell = () => {
    const place = getPlace();
    const news = JSON.stringify(place);
    if (!place || !root || news === toldPlace) return;
    const first = toldPlace === "";
    toldPlace = news;
    updateStore(store, { panes: place.panes, pane: place.pane });
    if (!first) options.onPlaceChange?.(place);
  };

  /* A strip: it scrolls as the browser has it, and an observer says which picture is at its line. */
  let lines: IntersectionObserver | undefined;
  /** How far down its picture the line stood as the strip came to rest: kept at another width. */
  let share = clamp(options.defaultPlace?.share ?? 0, 0, 1);
  /** Whether the reader was sent to a share of the picture, and not to its top. */
  let sentShare = options.defaultPlace?.share !== undefined;
  /** The picture the strip was last at, by a scroll or because it was sent there. */
  let stripAt = startAt(options);
  /** Where it was put, as long as nobody scrolled on: that says nothing of what is read. */
  let putAt: number | undefined;
  const isAtEnd = (strip: HTMLElement) =>
    strip.scrollTop > 0 && strip.scrollTop + strip.clientHeight >= strip.scrollHeight - 2;
  /** The picture at the line, by the heights of all: those that are not laid out have theirs too. */
  const indexAtLine = (strip: HTMLElement): number => {
    const items = getItems();
    if (isAtEnd(strip)) return items.length - 1;
    const column = find("column");
    const view = root?.ownerDocument.defaultView;
    if (!column || !view) return getAt();
    const frame = column.querySelector<HTMLElement>(part("frame"));
    const gap = frame ? Number.parseFloat(view.getComputedStyle(frame).marginBottom) || 0 : 0;
    const start = Number.parseFloat(view.getComputedStyle(column).paddingTop) || 0;
    const top = column.getBoundingClientRect().top - strip.getBoundingClientRect().top + start;
    let left = strip.clientHeight * LINE - top;
    for (const [index, item] of items.entries()) {
      left -= column.offsetWidth / ratioOf(item) + gap;
      if (left <= 0) return index;
    }
    return items.length - 1;
  };
  /** Goes to what the scroll stands at: far off as well, where no picture was laid out. */
  const seek = () => {
    const strip = find("stage");
    if (!strip || !isStrip() || sent || putAt === strip.scrollTop) return;
    putAt = undefined;
    const index = indexAtLine(strip);
    if (index !== getAt()) goTo(index, true);
  };
  const standStrip = () => {
    const strip = find("stage");
    const frame = frameAt(getAt());
    if (!strip || !frame || !isStrip()) return;
    const top = frame.getBoundingClientRect().top - strip.getBoundingClientRect().top;
    const last = getAt() === getItems().length - 1 && isAtEnd(strip);
    const far = (strip.clientHeight * LINE - top) / Math.max(1, frame.offsetHeight);
    share = last ? 1 : clamp(far, 0, 1);
    tell();
  };
  let resting: ReturnType<typeof setTimeout> | undefined;
  const frameAt = (index: number) =>
    root?.querySelector<HTMLElement>(`${part("frame")}[data-index="${index}"]`) ?? undefined;
  const onScroll = () => {
    clearTimeout(resting);
    resting = setTimeout(() => {
      resting = undefined;
      seek();
      standStrip();
    }, 120);
  };
  const toPicture = (keep: boolean) => {
    const strip = find("stage");
    const frame = frameAt(getAt());
    if (!strip || !frame) return;
    const column = find("column");
    const face = column && root?.ownerDocument.defaultView?.getComputedStyle(column);
    // Below what is kept free for the bar over it.
    const start = Number.parseFloat(face?.paddingTop ?? "") || 0;
    strip.scrollTop = keep
      ? frame.offsetTop + frame.offsetHeight * share - strip.clientHeight * LINE
      : frame.offsetTop - start;
    putAt = strip.scrollTop;
  };
  /** Which pictures of a strip are in view: asked only where nothing is loaded ahead. */
  let shows: IntersectionObserver | undefined;
  const inView = new Set<number>();
  const watchShown = (strip: HTMLElement, Observer: typeof IntersectionObserver) => {
    if (getPreload() > 0) return;
    shows = new Observer(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const index = Number((target as HTMLElement).dataset.index);
          if (isIntersecting) inView.add(index);
          else inView.delete(index);
        }
        const before = store.getState().shown;
        // One that is just out of view keeps its picture: it is not asked for twice.
        const kept = before.filter((index) => Math.abs(index - getAt()) <= 4);
        const shown = [...new Set([...kept, ...inView])].sort((a, b) => a - b);
        if (shown.join() !== before.join()) updateStore(store, { shown });
      },
      { root: strip },
    );
    for (const frame of strip.querySelectorAll(part("frame"))) shows.observe(frame);
  };
  const watchStrip = () => {
    lines?.disconnect();
    lines = undefined;
    shows?.disconnect();
    shows = undefined;
    inView.clear();
    const strip = find("stage");
    const Observer = root?.ownerDocument.defaultView?.IntersectionObserver;
    if (!isStrip() || !strip || !Observer) return;
    lines = new Observer(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) seek();
      },
      { root: strip, rootMargin: `-${LINE * 100}% 0px -${99 - LINE * 100}% 0px` },
    );
    watchShown(strip, Observer);
    // The room of the others as well: a scroll bar goes there at once.
    for (const place of strip.querySelectorAll(`${part("frame")}, ${part("space")}`))
      lines.observe(place);
  };
  const stripFrom = () => Math.max(0, Math.floor((getAt() - STRIP) / STEP) * STEP);
  const stripTo = () => Math.min(getItems().length, stripFrom() + 2 * STRIP + STEP);

  const onKeyDown = (event: WeiUIEvent) => {
    const target = event.target as Element | null;
    // A field or a menu in it has its own keys; the dialog it stands in is no such thing.
    const typed = target?.closest?.(TYPED);
    if (isShortcut(event) || isComposingKey(event) || (typed && root?.contains(typed))) return;
    const { key } = event;
    if (isOverview()) {
      if (key === "Escape") {
        prevent(event);
        setOverview(false);
      } else onCellKey(event);
      return;
    }
    const by = (key === "ArrowRight" ? way() : -way()) as 1 | -1;
    if (key === "Escape") {
      if (!options.onClose) return;
      prevent(event);
      if (isLarge()) toRest();
      else close();
    } else if (isLarge() && key?.startsWith("Arrow")) {
      const end = ends(size);
      if (key === "ArrowLeft" || key === "ArrowRight")
        x = limit(x + (key === "ArrowLeft" ? 80 : -80), end.x);
      else y = limit(y + (key === "ArrowUp" ? 80 : -80), end.y);
      prevent(event);
      draw(true);
    } else if (key === "ArrowLeft" || key === "ArrowRight") {
      prevent(event);
      turn(by);
    } else if ((key === "PageDown" || key === "PageUp") && !isStrip()) {
      prevent(event);
      turn(key === "PageDown" ? 1 : -1);
    } else if (key === "Home" || key === "End") {
      prevent(event);
      goTo(key === "Home" ? 0 : getItems().length - 1);
    } else if (isStrip() && live(options.stripStep) && isStep(event)) {
      prevent(event);
      stepStrip(key === "PageUp" || (event as { shiftKey?: boolean }).shiftKey ? -1 : 1);
    } else if (key === "+" || key === "=" || key === "-" || key === "0") {
      prevent(event);
      const now = isStrip() ? getScale() : size / base.size;
      zoomTo(key === "0" ? 1 : now * (key === "-" ? 1 / 1.4 : 1.4));
    }
  };
  const zoomTo = (to: number) => {
    measure();
    if (isStrip()) widen(to, middle(), middle(), true);
    else if (to <= 1.01) toRest();
    else grow(base.size * Math.min(to, MOST), middle(), true);
    wind();
  };

  let scrubbed: ReturnType<typeof setTimeout> | undefined;
  const scrub = (event: WeiUIEvent) => {
    const to = Number(fieldValue(event.target)) - 1;
    if (!Number.isFinite(to)) return;
    updateStore(store, { scrub: to });
    // The number goes along; the picture comes once the thumb rests.
    clearTimeout(scrubbed);
    scrubbed = setTimeout(() => {
      updateStore(store, { scrub: undefined });
      goTo(to);
    }, 160);
  };

  const button = (
    name: string,
    label: string,
    press: () => void,
    attributes?: WeiDOMProps["attributes"],
  ): WeiDOMProps => ({
    attributes: {
      ...semanticPart(COMPONENT, name),
      type: "button",
      "aria-label": label,
      ...attributes,
    },
    listeners: { click: press },
  });
  const isOver = (by: 1 | -1) => !canTurn(by) && !options.onPastEnd;

  return {
    ...baseController(store),
    getAt,
    isPlaying,
    isStrip,
    goTo: (at, { pane = 0, share: to } = {}) => goTo(at, false, pane, to),
    getPlace,
    getScroller: () => (isStrip() ? find("stage") : undefined),
    isChrome,
    setChrome,
    getGrounds,
    getGroundProps: ({ item }) => ({
      attributes: {
        ...semanticPart(COMPONENT, "ground"),
        "aria-hidden": true,
        "data-current": item.id === getItems()[getAt()]?.id ? "" : undefined,
      },
    }),
    hasCount: () => getItems().length > 1,
    getPane,
    getPanes: () => paneCount(getAt()),
    turn,
    setPlaying,
    close,
    zoomTo,
    canTurn,
    observe: (element) => {
      root = (element as HTMLElement | null | undefined) ?? undefined;
      const held = root;
      const view = root?.ownerDocument?.defaultView;
      if (!held || !view) return () => {};
      const pictures = find("stage");
      const life = new view.AbortController();
      const { signal } = life;
      pictures?.addEventListener("pointerdown", onDown, { signal });
      pictures?.addEventListener("pointermove", onMove, { signal });
      pictures?.addEventListener("pointerup", onUp, { signal });
      pictures?.addEventListener("pointercancel", onUp, { signal });
      pictures?.addEventListener("wheel", onWheel, { signal, passive: false });
      pictures?.addEventListener("scroll", onScroll, { signal, passive: true });
      // The second finger on a strip widens it: said as it lands, or the browser scrolls with both.
      pictures?.addEventListener(
        "touchstart",
        (event) => {
          if (isStrip() && event.touches.length > 1 && event.cancelable) event.preventDefault();
        },
        { signal, passive: false },
      );
      held.ownerDocument.addEventListener("visibilitychange", wind, { signal });
      const sizes = view.ResizeObserver
        ? new view.ResizeObserver(() => {
            const strip = isStrip() ? find("stage") : undefined;
            const frame = strip && !sent ? frameAt(getAt()) : undefined;
            const before = frame?.getBoundingClientRect().top;
            fitBars();
            lookAtRail();
            measure();
            if (strip) {
              const width = find("column")?.offsetWidth ?? 0;
              if (width === stripWidth) {
                // Only a bar, or the height of the view: what the reader looks at stays there.
                const by =
                  frame && before !== undefined ? frame.getBoundingClientRect().top - before : 0;
                if (by !== 0 && strip.scrollTop > 1) strip.scrollTop += by;
                return;
              }
              stripWidth = width;
              drift.stop();
              toPicture(true);
              drift.update();
              return;
            }
            if (isLarge()) {
              const end = ends(size);
              x = limit(x, end.x);
              y = limit(y, end.y);
            } else rest();
            draw();
            dress();
          })
        : undefined;
      if (pictures) sizes?.observe(pictures);
      watching = () => attend(signal, sizes);
      fitBars();
      watching();
      drift.listen(signal);
      if (!held.contains(held.ownerDocument.activeElement)) held.focus({ preventScroll: true });
      // With the focus on the dialog itself the keys are those of what it shows.
      const layer = held.closest<HTMLElement>("dialog, [data-wui-layer]");
      layer?.addEventListener(
        "keydown",
        (event) => {
          if (event.target === layer && !event.defaultPrevented) onKeyDown(event);
        },
        { signal, capture: true },
      );
      // Pictures of the owner's say their shape as well.
      pictures?.addEventListener(
        "load",
        (event) => {
          const image = event.target as HTMLImageElement;
          const frame = image.closest?.<HTMLElement>(part("frame"));
          const item = getItems()[Number(frame?.dataset.index)];
          if (image.tagName === "IMG" && item && !image.closest(".wui-media-viewer__overlay"))
            learn(item, image);
        },
        { signal, capture: true },
      );
      for (const news of ["pointermove", "pointerdown", "keydown", "focusin"])
        held.addEventListener(
          news,
          (event) => {
            const mouse = (event as PointerEvent).pointerType === "mouse";
            stir(event.type === "pointermove" ? mouse : event.type !== "pointerdown");
          },
          { signal, passive: true },
        );
      stir(false);
      measure();
      rest();
      draw();
      dress();
      // Where it begins is no news.
      if (!isStrip()) tell();
      arrive();
      wind();
      return () => {
        drift.stop();
        life.abort();
        sizes?.disconnect();
        lines?.disconnect();
        shows?.disconnect();
        for (const each of [timer, wait, resting, scrubbed, hiding]) clearTimeout(each);
        fingers.clear();
        root = undefined;
      };
    },
    getRevision: () =>
      [
        getAt(),
        getPane(),
        live(options.panes),
        live(options.apart)?.join(" "),
        getPreload() === 0,
        // The shapes the owner says, as they come: of a strip, those near.
        isStrip()
          ? getItems()
              .slice(stripFrom(), stripTo())
              .reduce((sum, item) => sum + 1 / ratioOf(item), 0)
              .toFixed(3)
          : "",
        getLayout(),
        isRtl(),
        sheetCount(),
        stripFrom(),
        store.getState().known,
      ].join(),
    rendered: () => {
      if (!root) return;
      watching?.();
      centre();
      // Pictures that came before anything listened: the page was drawn on a server.
      for (const image of root.querySelectorAll<HTMLImageElement>(`img${part("picture")}`)) {
        const item = getItems()[Number(image.dataset.index)];
        if (item && image.complete && image.naturalWidth > 0) learn(item, image);
      }
      if (isStrip()) {
        rest();
        // The owner went elsewhere, or did not go along with a scroll.
        if (!sent && getAt() !== stripAt) {
          sent = true;
          sentShare = false;
          share = 0;
        }
        stripAt = getAt();
        if (sent) {
          drift.stop();
          toPicture(sentShare);
        } else if (held) {
          // What became taller or lower above the reader moves nothing they look at.
          const strip = find("stage");
          const frame = frameAt(held.index);
          if (strip && frame) strip.scrollTop += frame.getBoundingClientRect().top - held.top;
        }
        held = undefined;
        // Sent there, or come to rest where nothing was laid out before.
        if (sent || resting === undefined) standStrip();
        sent = false;
        watchStrip();
        drift.update();
      } else {
        lines?.disconnect();
        if (stage.width === 0) measure();
        if (settled !== sheetOf(getAt()) || !isLarge()) rest();
        draw(near);
        dress();
        tell();
      }
      wind();
    },
    getSheets: () => {
      const at = sheetOf(getAt());
      const ahead = getPreload();
      const reach = Math.max(1, ahead);
      const sheets: ViewerSheet[] = [];
      for (
        let index = Math.max(0, at - reach);
        index <= Math.min(sheetCount() - 1, at + reach);
        index += 1
      ) {
        const pages = pagesOf(index).flatMap(
          (page) => pageAt(page, Math.abs(index - at) <= ahead) ?? [],
        );
        const [first] = pages;
        if (first) sheets.push({ key: first.key, index, current: index === at, pages });
      }
      return sheets;
    },
    getPages: () => {
      const at = getAt();
      const preload = getPreload();
      // What is in view whatever part of the picture the line is at, and so many views beyond.
      const view = stage.height || 900;
      const room = preload * view;
      const column = stripWidth || 700;
      const close = new Set([at]);
      // Until the page has told, the one that is read alone.
      const asks =
        preload === 0 &&
        (!root || root.ownerDocument.defaultView?.IntersectionObserver !== undefined);
      if (asks) for (const index of store.getState().shown) close.add(index);
      for (const way of asks ? [] : [-1, 1]) {
        let far = -(way < 0 ? LINE : 1 - LINE) * view;
        for (let index = at + way; index >= stripFrom() && index < stripTo(); index += way) {
          const item = getItems()[index];
          if (!item || (far >= room && Math.abs(index - at) > preload)) break;
          close.add(index);
          far += column / ratioOf(item);
        }
      }
      const pages: ViewerPage[] = [];
      for (let index = stripFrom(); index < stripTo(); index += 1) {
        const page = pageAt(index, close.has(index));
        if (page) pages.push(page);
      }
      return pages;
    },
    getThumbs: () => {
      const at = placeIn(getAt());
      const { from, to } = store.getState().rail ?? { from: at - THUMBS, to: at + THUMBS + 1 };
      const thumbs: ViewerPage[] = [];
      for (let place = from; place < to; place += 1) {
        const page = pageAt(placeIn(place), true);
        if (page) thumbs.push(page);
      }
      return thumbs;
    },
    getRailProps: () => ({
      attributes: semanticPart(COMPONENT, "rail"),
      style: { "--wui-media-viewer-rest": Math.max(0, getItems().length - 1) },
    }),
    getCurrent: () => {
      const page = pageAt(getAt(), true);
      return page ? [page] : [];
    },
    isFailed: ({ item }) => failed.has(item.id),
    getPacing: () =>
      [live(options.stripSpeed), live(options.paused), getLayout(), isOverview()].join(),
    setPacing: () => {
      drift.update();
      wind();
    },
    isOverview,
    setOverview,
    observeOverview: (element) => {
      const held = element as HTMLElement | null | undefined;
      const view = held?.ownerDocument?.defaultView;
      if (!held || !view) return () => {};
      grid = held;
      const life = new view.AbortController();
      const fit = () => {
        const columns = Math.max(2, Math.floor((held.clientWidth - 8) / (CELL + 8)));
        const { cells } = store.getState();
        const changed = columns !== cells.columns;
        if (changed) updateStore(store, { cells: { ...cells, columns } });
        const row = Math.floor((cell ?? getAt()) / columns) * ROW;
        if (changed || held.scrollTop === 0)
          held.scrollTop = row - Math.max(0, (held.clientHeight - ROW) / 2);
        lookAtCells();
      };
      const sizes = view.ResizeObserver ? new view.ResizeObserver(fit) : undefined;
      sizes?.observe(held);
      held.addEventListener("scroll", lookAtCells, { signal: life.signal, passive: true });
      fit();
      held.focus({ preventScroll: true });
      return () => {
        life.abort();
        sizes?.disconnect();
        grid = undefined;
      };
    },
    getCells: () => {
      const { from: first, to } = store.getState().cells;
      const cells: ViewerPage[] = [];
      for (let index = first; index < Math.min(to, getItems().length); index += 1) {
        const page = pageAt(index, true);
        if (page) cells.push(page);
      }
      return cells;
    },
    getCellNumber: ({ index }) => text.format().number(index + 1),
    getPagesProps: () =>
      button("pages", text.strings().pages, () => setOverview(!isOverview()), {
        "aria-expanded": isOverview(),
      }),
    getOverviewProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "overview"),
        role: "group",
        "aria-label": text.strings().pages,
        tabIndex: 0,
      },
    }),
    getCellsProps: () => {
      const { from: first, columns } = store.getState().cells;
      return {
        attributes: semanticPart(COMPONENT, "cells"),
        style: {
          "--wui-media-viewer-columns": columns,
          "block-size": `${Math.ceil(getItems().length / columns) * ROW}px`,
          "padding-block-start": `${(first / columns) * ROW}px`,
        },
      };
    },
    getCellProps: ({ index }) =>
      button(
        "cell",
        text.strings().picture(index + 1, text.format()),
        () => {
          goTo(index);
          setOverview(false);
        },
        {
          "data-index": index,
          tabIndex: index === (cell ?? getAt()) ? 0 : -1,
          "aria-current": index === getAt() ? "true" : undefined,
        },
      ),
    getColumnProps: () => ({
      attributes: semanticPart(COMPONENT, "column"),
      style: { "--wui-media-viewer-scale": getScale() },
    }),
    getCountText: () =>
      text
        .strings()
        .count((store.getState().scrub ?? getAt()) + 1, getItems().length, text.format()),
    getRootProps: () => {
      const { large } = store.getState();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root"),
          role: "group",
          "aria-roledescription": text.strings().viewer,
          "aria-label": live(options.label) || text.strings().label,
          tabIndex: -1,
          "data-layout": getLayout(),
          "data-rtl": isRtl() ? "" : undefined,
          "data-bars": isChrome() ? "" : undefined,
          "data-large": large ? "" : undefined,
        },
        listeners: { keydown: onKeyDown },
      };
    },
    getBackdropProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "backdrop"), "aria-hidden": true },
    }),
    getStageProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "stage"),
        // What scrolls can be scrolled by the keyboard.
        tabIndex: isStrip() ? 0 : undefined,
      },
    }),
    getTrackProps: () => ({
      attributes: semanticPart(COMPONENT, "track"),
      style: { "--wui-media-viewer-at": sheetOf(getAt()) * way() },
    }),
    getSlideProps: ({ index, current }) => ({
      attributes: {
        ...semanticPart(COMPONENT, "slide"),
        "data-sheet": index,
        "data-current": current ? "" : undefined,
        "aria-hidden": current ? undefined : true,
        inert: current ? undefined : true,
      },
      style: { "--wui-media-viewer-slide": index * way() },
    }),
    getZoomProps: () => ({ attributes: semanticPart(COMPONENT, "zoom") }),
    getFrameProps: ({ item, index }) => {
      const ratio = ratioOf(item);
      const sum = isStrip()
        ? ratio
        : pagesOf(sheetOf(index)).reduce((all, page) => {
            const each = getItems()[page];
            return all + (each ? ratioOf(each) : 0);
          }, 0);
      return {
        attributes: { ...semanticPart(COMPONENT, "frame"), "data-index": index },
        style: {
          "--wui-media-viewer-ratio": round(ratio * 100) / 100,
          "--wui-media-viewer-share": round((ratio / (sum || 1)) * 100) / 100,
        },
      };
    },
    getPictureProps: ({ item, index }) => ({
      attributes: {
        ...semanticPart(COMPONENT, "picture"),
        src: item.src,
        srcSet: item.srcSet,
        alt: item.alt ?? text.strings().picture(index + 1, text.format()),
        decoding: "async",
        draggable: false,
        "data-index": index,
      },
      listeners: {
        load: (event: WeiUIEvent) => learn(item, event.currentTarget as HTMLImageElement),
        error: () => {
          failed.add(item.id);
          learnt();
        },
      },
    }),
    getRetryProps: ({ item, index }) =>
      button(
        "retry",
        `${text.strings().retry}, ${text.strings().picture(index + 1, text.format())}`,
        () => {
          failed.delete(item.id);
          learnt();
        },
      ),
    getSpaceProps: (side) => {
      const items = getItems();
      const pages = side === "before" ? items.slice(0, stripFrom()) : items.slice(stripTo());
      const tall = pages.reduce((sum, item) => sum + 1 / ratioOf(item), 0);
      return {
        attributes: { ...semanticPart(COMPONENT, "space"), "aria-hidden": true },
        style: {
          "--wui-media-viewer-tall": Math.round(tall * 1e4) / 1e4,
          "--wui-media-viewer-count": pages.length,
        },
      };
    },
    getCloseProps: () => button("close", text.strings().close, close),
    getPreviousProps: () =>
      button("previous", text.strings().previous, () => turn(-1), { disabled: isOver(-1) }),
    getNextProps: () => button("next", text.strings().next, () => turn(1), { disabled: isOver(1) }),
    getPlayProps: () =>
      button("play", isPlaying() ? text.strings().pause : text.strings().play, () =>
        setPlaying(!isPlaying()),
      ),
    getThumbProps: ({ index }) => {
      const props = button(
        "thumb",
        text.strings().picture(index + 1, text.format()),
        () => goTo(index),
        // The scrubber leads to every picture by the keyboard, with one stop.
        { tabIndex: -1, "aria-current": index === getAt() ? "true" : undefined },
      );
      return { ...props, style: { "--wui-media-viewer-off": placeIn(index) } };
    },
    getScrubProps: () => {
      const count = getItems().length;
      const at = (store.getState().scrub ?? getAt()) + 1;
      return {
        attributes: {
          ...semanticPart(COMPONENT, "scrub"),
          type: "range",
          min: 1,
          max: Math.max(1, count),
          step: 1,
          value: at,
          "aria-label": text.strings().scrub,
          "aria-valuetext": text.strings().count(at, count, text.format()),
        },
        listeners: { input: scrub, change: scrub },
      };
    },
  };

  function learn(item: MediaViewerItem, image: HTMLImageElement) {
    const { naturalWidth, naturalHeight } = image;
    if (!naturalWidth || !naturalHeight) return;
    const ratio = naturalWidth / naturalHeight;
    const before = shapes.get(item.id) ?? item.ratio;
    if (before !== undefined && Math.abs(before - ratio) < 0.005) {
      shapes.set(item.id, ratio);
      return;
    }
    // Said before it is known: where the reader is, is measured as it was.
    const news = () => {
      shapes.set(item.id, ratio);
      lastShape = ratio;
    };
    learnt(news);
  }
}
