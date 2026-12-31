/*
 * Pictures as large as the room they are looked at in. Fingers, the wheel and keys make one larger,
 * move it, turn to the next and pull it away.
 *
 * A gesture writes the `transform` of two elements itself, the track of all slides and the picture
 * looked at, and reads the page only as it begins: a runtime renders when another picture is turned
 * to, and never for a move. Where the picture rests, CSS brings it there (`data-glide`).
 */
import { partSelector, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  type LocalizedOptions,
  localized,
  type MediaViewerStrings,
  mediaViewerStrings,
} from "../i18n";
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

export interface MediaViewerState {
  at: number;
  playing: boolean;
  /** Whether what lies over the pictures shows. */
  bars: boolean;
  /** Whether the picture is larger than its place. */
  large: boolean;
  /** The picture the scrubber stands at while it is moved. */
  scrub: number | undefined;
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
  /** How many pictures or spreads on either side are loaded ahead; 0 for none. @default 1 */
  preload?: Live<number | undefined>;
  /** Whether it goes on by itself. */
  defaultPlaying?: boolean;
  playing?: () => boolean | undefined;
  onPlayingChange?: (playing: boolean) => void;
  /** How long a picture shows then, in milliseconds. @default 5000 */
  interval?: Live<number | undefined>;
  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  tapSides?: Live<boolean | undefined>;
  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true` takes
   * it over.
   */
  onTap?: (x: number, y: number) => boolean | undefined;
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
  goTo(at: number): void;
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
  getThumbs(): readonly ViewerPage[];
  /** The picture looked at, alone in a list: none of an empty viewer. */
  getCurrent(): readonly ViewerPage[];
  isFailed(page: ViewerPage): boolean;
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
const STRIP = 24;
const STEP = 12;
/** The share of a strip's height the picture that is read stands at. */
const LINE = 0.3;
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

export function createMediaViewerController(options: MediaViewerOptions): MediaViewerController {
  const text = localized(mediaViewerStrings, options);
  const store = createStore<MediaViewerState>({
    at: options.defaultAt ?? 0,
    playing: options.defaultPlaying ?? false,
    bars: true,
    large: false,
    scrub: undefined,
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
  const learnt = () => updateStore(store, { known: store.getState().known + 1 });

  /* Which pictures are seen at once. */
  let paired: { of: readonly unknown[]; sheets: readonly (readonly number[])[] } | undefined;
  const pairs = (): readonly (readonly number[])[] | undefined => {
    if (getLayout() !== "spread") return undefined;
    const items = getItems();
    const alone = live(options.coverAlone) ?? false;
    const of = [items, alone, store.getState().known];
    if (paired?.of.every((each, at) => each === of[at])) return paired.sheets;
    const sheets: number[][] = [];
    // A wide picture is a spread already.
    const wide = (index: number) => {
      const item = items[index];
      return item === undefined || (shapes.get(item.id) ?? item.ratio ?? 0) > 1;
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
  let stage = { left: 0, top: 0, width: 0, height: 0 };
  let picture = { width: 0, height: 0 };
  const measure = () => {
    const box = find("stage")?.getBoundingClientRect();
    if (box) stage = { left: box.left, top: box.top, width: box.width, height: box.height };
    const frames = [...(looked()?.querySelectorAll<HTMLElement>(part("frame")) ?? [])];
    picture = {
      width: frames.reduce((sum, frame) => sum + frame.offsetWidth, 0) || stage.width,
      height: Math.max(0, ...frames.map((frame) => frame.offsetHeight)) || stage.height,
    };
  };
  const looked = () =>
    root?.querySelector<HTMLElement>(`${part("slide")}[data-current] ${part("zoom")}`) ?? undefined;
  const ends = (at: number): Point => ({
    x: Math.max(0, (picture.width * at - stage.width) / 2),
    y: Math.max(0, (picture.height * at - stage.height) / 2),
  });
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
      zoom.style.transform =
        by === 1 && x === 0 && y + down === 0
          ? ""
          : `translate3d(${round(x)}px, ${round(y + down)}px, 0) scale(${by})`;
    }
    const backdrop = find("backdrop");
    if (backdrop) backdrop.style.opacity = down > 0 ? `${Math.max(0, 1 - down / 420)}` : "";
    const large = size > 1.01;
    if (large !== store.getState().large) updateStore(store, { large });
  };
  const rest = () => {
    size = 1;
    x = y = along = down = 0;
  };
  /** To a size, about a point of the window that stays where it is. */
  const grow = (to: number, point: Point, glide: boolean) => {
    const from = {
      x: point.x - stage.left - stage.width / 2,
      y: point.y - stage.top - stage.height / 2,
    };
    const end = ends(to);
    x = limit(from.x - ((from.x - x) * to) / size, end.x);
    y = limit(from.y - ((from.y - y) * to) / size, end.y);
    size = to;
    draw(glide);
  };
  const middle = (): Point => ({
    x: stage.left + stage.width / 2,
    y: stage.top + stage.height / 2,
  });

  /* The slideshow: a picture shows for its time only while somebody can see it at rest. */
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wind = () => {
    clearTimeout(timer);
    if (!root || !isPlaying() || root.ownerDocument.hidden || size > 1.01 || fingers.size > 0)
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
  const goTo = (to: number, scrolled = false) => {
    const at = clamp(Math.round(to), 0, Math.max(0, getItems().length - 1));
    if (at === getAt()) {
      along = 0;
      draw(true);
      return;
    }
    if (!scrolled) sent = true;
    const before = sheetOf(getAt());
    const next = sheetOf(at);
    if (next !== before) {
      // The one that is left is at rest when it is seen again.
      const zoom = looked();
      if (zoom) {
        glides(zoom, true);
        zoom.style.transform = "";
      }
      rest();
    }
    if (options.at?.() === undefined) updateStore(store, { at });
    options.onAtChange?.(at);
    near = Math.abs(next - before) <= 1;
    draw(near);
    wind();
  };
  /** Whether the last turn was to a neighbour: the row glides there, and does not fly past others. */
  let near = false;
  const canTurn = (by: 1 | -1) => {
    const to = sheetOf(getAt()) + by;
    return to >= 0 && to < sheetCount();
  };
  const turn = (by: 1 | -1) => {
    if (canTurn(by)) {
      goTo(pagesOf(sheetOf(getAt()) + by)[0] ?? 0);
      return;
    }
    along = 0;
    draw(true);
    options.onPastEnd?.(by);
  };

  /* Out of the picture it was opened from, and back. */
  const originOf = (): HTMLElement | undefined => {
    const at = getAt();
    const item = getItems()[at];
    const from = item && (options.origin?.(item, at) as HTMLElement | null | undefined);
    return from ? (imagePart(from, "picture") ?? from) : undefined;
  };
  const isCalm = () =>
    root?.ownerDocument.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
    true;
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
    if (does === "pinch") {
      if (fingers.size < 2) return;
      const now = both();
      const wanted = (from.size * now.far) / from.far;
      size = wanted;
      if (wanted < 1) size = 1 - (1 - wanted) / 2;
      else if (wanted > MOST) size = MOST + (wanted - MOST) / 4;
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
      if (size > 1.01) does = "move";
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
      x = across / 2;
    } else return;
    draw();
  };
  const tap = (point: Point) => {
    const at = {
      x: stage.width > 0 ? (point.x - stage.left) / stage.width : 0.5,
      y: stage.height > 0 ? (point.y - stage.top) / stage.height : 0.5,
    };
    if (options.onTap?.(at.x, at.y) === true) return;
    if (live(options.tapSides) && size <= 1.01 && (at.x < 0.28 || at.x > 0.72)) {
      const by = (at.x > 0.5 ? way() : -way()) as 1 | -1;
      if (isStrip()) {
        const strip = find("stage");
        strip?.scrollBy({
          top: (at.x > 0.5 ? 0.85 : -0.85) * strip.clientHeight,
          behavior: isCalm() ? "auto" : "smooth",
        });
      } else turn(by);
      return;
    }
    updateStore(store, { bars: !store.getState().bars });
  };
  const onUp = (event: PointerEvent) => {
    const cancelled = event.type === "pointercancel";
    if (isStrip()) {
      const still = Math.hypot(event.clientX - last.x, event.clientY - last.y) < START;
      if (cancelled || !still || event.button !== 0 || isOwn(event.target)) return;
      measure();
      tap({ x: event.clientX, y: event.clientY });
      return;
    }
    if (!fingers.delete(event.pointerId)) return;
    if (does === "pinch") {
      size = clamp(size, 1, MOST);
      const end = ends(size);
      x = limit(x, end.x);
      y = limit(y, end.y);
      draw(true);
      // The finger that is left goes on by moving it.
      if (fingers.size > 0) {
        begin(event.timeStamp);
        does = size > 1.01 ? "move" : "none";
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
      else {
        down = x = 0;
        draw(true);
      }
    } else if (does === undefined && !cancelled) {
      clearTimeout(wait);
      const point = { x: event.clientX, y: event.clientY };
      if (event.timeStamp - pressed < SECOND) {
        pressed = Number.NEGATIVE_INFINITY;
        grow(size > 1.01 ? 1 : TWICE, point, true);
      } else {
        pressed = event.timeStamp;
        wait = setTimeout(() => tap(point), SECOND);
      }
    }
    wind();
  };
  const onWheel = (event: WheelEvent) => {
    if (isStrip() || isOwn(event.target)) return;
    event.preventDefault();
    if (fingers.size > 0) return;
    if (stage.width === 0 || size <= 1.01) measure();
    // Two fingers on a touch pad come as small steps with Ctrl.
    const by = Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.0022));
    grow(clamp(size * by, 1, MOST), { x: event.clientX, y: event.clientY }, false);
    wind();
  };

  /* A strip: it scrolls as the browser has it, and an observer says which picture is at its line. */
  let lines: IntersectionObserver | undefined;
  /** How far down its picture the line stood as the strip came to rest: kept at another width. */
  let share = 0;
  let resting: ReturnType<typeof setTimeout> | undefined;
  const frameAt = (index: number) =>
    root?.querySelector<HTMLElement>(`${part("frame")}[data-index="${index}"]`) ?? undefined;
  const onScroll = () => {
    clearTimeout(resting);
    resting = setTimeout(() => {
      const strip = find("stage");
      const frame = frameAt(getAt());
      if (!strip || !frame || !isStrip()) return;
      const line = strip.scrollTop + strip.clientHeight * LINE;
      share = clamp((line - frame.offsetTop) / Math.max(1, frame.offsetHeight), 0, 1);
    }, 120);
  };
  const toPicture = (keep: boolean) => {
    const strip = find("stage");
    const frame = frameAt(getAt());
    if (!strip || !frame) return;
    strip.scrollTop = keep
      ? frame.offsetTop + frame.offsetHeight * share - strip.clientHeight * LINE
      : frame.offsetTop;
  };
  const watchStrip = () => {
    lines?.disconnect();
    lines = undefined;
    const strip = find("stage");
    const Observer = root?.ownerDocument.defaultView?.IntersectionObserver;
    if (!isStrip() || !strip || !Observer) return;
    lines = new Observer(
      (entries) => {
        const seen = entries.filter((entry) => entry.isIntersecting).at(-1);
        const index = Number((seen?.target as HTMLElement | undefined)?.dataset.index);
        if (seen && !sent && index !== getAt()) goTo(index, true);
      },
      { root: strip, rootMargin: `-${LINE * 100}% 0px -${99 - LINE * 100}% 0px` },
    );
    for (const frame of root?.querySelectorAll(part("frame")) ?? []) lines.observe(frame);
  };
  const stripFrom = () => Math.max(0, Math.floor((getAt() - STRIP) / STEP) * STEP);
  const stripTo = () => Math.min(getItems().length, stripFrom() + 2 * STRIP + STEP);

  const onKeyDown = (event: WeiUIEvent) => {
    const target = event.target as Element | null;
    if (isShortcut(event) || isComposingKey(event) || target?.closest?.(TYPED)) return;
    const { key } = event;
    const by = (key === "ArrowRight" ? way() : -way()) as 1 | -1;
    if (key === "Escape") {
      if (!options.onClose) return;
      prevent(event);
      if (size > 1.01) zoomTo(1);
      else close();
    } else if (size > 1.01 && key?.startsWith("Arrow")) {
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
    } else if (!isStrip() && (key === "+" || key === "=" || key === "-" || key === "0")) {
      prevent(event);
      zoomTo(key === "0" ? 1 : size * (key === "-" ? 1 / 1.4 : 1.4));
    }
  };
  const zoomTo = (to: number) => {
    measure();
    grow(clamp(to, 1, MOST), middle(), true);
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
    goTo: (at) => goTo(at),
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
      held.ownerDocument.addEventListener("visibilitychange", wind, { signal });
      const sizes = view.ResizeObserver
        ? new view.ResizeObserver(() => {
            if (isStrip()) {
              toPicture(true);
              return;
            }
            measure();
            const end = ends(size);
            x = limit(x, end.x);
            y = limit(y, end.y);
            draw();
          })
        : undefined;
      if (pictures) sizes?.observe(pictures);
      if (!held.contains(held.ownerDocument.activeElement)) held.focus({ preventScroll: true });
      draw();
      arrive();
      wind();
      return () => {
        life.abort();
        sizes?.disconnect();
        lines?.disconnect();
        for (const each of [timer, wait, resting, scrubbed]) clearTimeout(each);
        fingers.clear();
        root = undefined;
      };
    },
    getRevision: () =>
      [getAt(), getLayout(), isRtl(), sheetCount(), stripFrom(), store.getState().known].join(),
    rendered: () => {
      if (!root) return;
      // Pictures that came before anything listened: the page was drawn on a server.
      for (const image of root.querySelectorAll<HTMLImageElement>(`img${part("picture")}`)) {
        const item = getItems()[Number(image.dataset.index)];
        if (item && image.complete && image.naturalWidth > 0) learn(item, image);
      }
      if (isStrip()) {
        rest();
        if (sent) toPicture(false);
        sent = false;
        watchStrip();
      } else {
        lines?.disconnect();
        draw(near);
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
      const reach = getPreload() + 2;
      const pages: ViewerPage[] = [];
      for (let index = stripFrom(); index < stripTo(); index += 1) {
        const page = pageAt(index, Math.abs(index - at) <= reach);
        if (page) pages.push(page);
      }
      return pages;
    },
    getThumbs: () => {
      const at = getAt();
      const thumbs: ViewerPage[] = [];
      for (let index = at - THUMBS; index <= at + THUMBS; index += 1) {
        const page = pageAt(index, true);
        if (page) thumbs.push(page);
      }
      return thumbs;
    },
    getCurrent: () => {
      const page = pageAt(getAt(), true);
      return page ? [page] : [];
    },
    isFailed: ({ item }) => failed.has(item.id),
    getCountText: () =>
      text
        .strings()
        .count((store.getState().scrub ?? getAt()) + 1, getItems().length, text.format()),
    getRootProps: () => {
      const { bars, large } = store.getState();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root"),
          role: "group",
          "aria-roledescription": text.strings().viewer,
          "aria-label": live(options.label) || text.strings().label,
          tabIndex: -1,
          "data-layout": getLayout(),
          "data-rtl": isRtl() ? "" : undefined,
          "data-bars": bars ? "" : undefined,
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
          "--wui-media-viewer-tall": round(tall * 100) / 100,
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
      return { ...props, style: { "--wui-media-viewer-off": (index - getAt()) * way() } };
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
    lastShape = ratio;
    if (Math.abs(ratioOf(item) - ratio) < 0.005 && shapes.has(item.id)) return;
    const before = shapes.get(item.id) ?? item.ratio;
    shapes.set(item.id, ratio);
    if (before === undefined || Math.abs(before - ratio) >= 0.005) learnt();
  }
}
