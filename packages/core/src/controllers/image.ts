import { semanticPart, type WeiDOMProps } from "../dom";
import { removeKeepingFocus } from "../focus";
import { createStore } from "../store";
import { baseController, type Controller, type Live, live, updateStore } from "./shared";

/** How a picture sits in a frame of another shape. */
export type ImageFit = "auto" | "cover" | "contain";
/** `idle` until it is on the page: as the server renders it, shown as soon as the browser has it. */
export type ImageStatus = "idle" | "loading" | "loaded" | "failed";

export interface ImageState {
  status: ImageStatus;
  /** Whether its place was seen empty before it came: it then fades in. */
  late: boolean;
  /** Its own width over its height, once it has loaded. */
  shape: number | undefined;
}
export interface ImageOptions {
  /** The picture. Without it, the frame holds what stands in for it. */
  src?: Live<string | undefined>;
  /** The same picture in other sizes, for the browser to choose from. */
  srcSet?: Live<string | undefined>;
  /** A colour or the `data:` URL of a tiny picture, blurred to fill the frame until the picture is decoded. */
  placeholder?: Live<string | undefined>;
  /** How wide the picture is shown, for the browser to choose from `srcSet`. */
  sizes?: Live<string | undefined>;
  /** What the picture shows. Empty, it is decoration, and a screen reader passes over it. */
  alt?: Live<string | undefined>;
  /**
   * The frame's width over its height: `3 / 4`, or `"16 / 9"`. The frame keeps it before the
   * picture comes and if it never does. Without it the picture keeps its own shape or, with `fit`
   * given as `cover` or `contain`, fills the box it is in.
   */
  ratio?: Live<number | string | undefined>;
  /**
   * How a picture of another shape sits in the frame: whole (`contain`), or filling it and cut
   * (`cover`). `auto` cuts one that is within a tenth of the frame's shape, and keeps any other
   * whole.
   * @default "auto"
   */
  fit?: Live<ImageFit>;
  /** The part of the picture a cut keeps, as CSS `object-position`: `"50% 30%"`. */
  position?: Live<string | undefined>;
  /** `lazy` waits until the picture is near the screen. @default "lazy" */
  loading?: Live<"lazy" | "eager">;
  /** For a picture the page is about: it is loaded at once, before the others. */
  priority?: Live<boolean>;
  /** Called when the reader asks for a picture that did not load again. */
  onRetry?: () => void;
  /** Called when the badge on the picture is pressed. Without it, the badge is only text. */
  onBadge?: () => void;
  /** The time, in milliseconds. @default the clock */
  now?: () => number;
}
export interface ImageController extends Controller<ImageState> {
  /** Whether the picture itself is rendered: there is one, and it has not failed. */
  isShown(): boolean;
  isFailed(): boolean;
  /** Whether a press asks for it again: it failed, and `onRetry` is given. */
  isRetryable(): boolean;
  /** How it sits in its frame, `auto` decided. */
  getFit(): "cover" | "contain";
  /**
   * For a runtime to call with the picture once it is on the page: it may have loaded, or failed,
   * before anything listened.
   */
  appear(picture: unknown): void;
  /** For a runtime to call when the source has changed: a new one is worth another try. */
  reset(): void;
  /** Asks for the picture again. */
  retry(): void;
  getRootProps(): WeiDOMProps;
  /** The `<img>`. */
  getPictureProps(): WeiDOMProps;
  /** What stands in the place of a picture there is none of, or that did not load. */
  getFallbackProps(): WeiDOMProps;
  /** The button over it that asks for the picture again. */
  getRetryProps(): WeiDOMProps;
  /** What the consumer lays over the picture. */
  getLayerProps(): WeiDOMProps;
  /** The few words in the picture's corner: a button where `onBadge` is given. */
  getBadgeProps(): WeiDOMProps;
}

/** A picture that comes this soon was at hand: it is simply there, in milliseconds. */
const AT_HAND = 100;
/** How far a picture's shape may be from its frame's for `auto` to cut it to fit. */
const NEAR = 1.1;
const IDLE: ImageState = { status: "idle", late: false, shape: undefined };

// Only an inline bitmap may become a URL. A colour goes to background-color, never a shorthand.
function placeholderOf(value: string | undefined) {
  if (!value || typeof value !== "string" || value.length > 16384) return;
  const text = value.trim();
  if (/^data:image\/(?:jpeg|png|gif|webp|avif);base64,[a-z0-9+/]+={0,2}$/i.test(text))
    return { kind: "picture", value: `url(${text})` };
  if (
    /^(?:#[\da-f]{3,4}|#[\da-f]{6}(?:[\da-f]{2})?|[a-z]+|(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color|var)\([\w.,% /+-]+\))$/i.test(
      text,
    )
  )
    return { kind: "colour", value: text };
}

/**
 * The pictures that have been on the page, by their address, the last seen last. An `<img>` that
 * is made again asks for its picture lazily and draws it later, though it is at hand: its frame
 * would be empty for a moment each time a page or a row comes back. An element of its own keeps
 * each at hand.
 */
const seen = /* @__PURE__ */ new Map<string, Node>();
const SEEN_MOST = 240;
function noteSeen(src: string | undefined, picture: unknown): void {
  const element = picture as Partial<HTMLImageElement> | null | undefined;
  if (src === undefined || element?.cloneNode === undefined) return;
  const kept = seen.get(src) ?? element.cloneNode();
  seen.delete(src);
  seen.set(src, kept);
  const [oldest] = seen.keys();
  if (seen.size > SEEN_MOST && oldest !== undefined) seen.delete(oldest);
}

/** A ratio as CSS writes it — `16 / 9`, `1.5` — as a number. */
function numberOf(ratio: number | string | undefined): number | undefined {
  const [width = Number.NaN, height = 1] = String(ratio).split("/").map(Number);
  const value = width / height;
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

/**
 * Which of the eight tones a name has, 1 to 8: always the same one, so that a cover without a
 * picture is known again by its colour.
 */
export function imageToneOf(name: string): number {
  let sum = 7;
  for (const letter of name) sum = (sum * 31 + (letter.codePointAt(0) ?? 0)) % 9973;
  return (sum % 8) + 1;
}

/** What a cover without a picture reads: down its spine there is room for eight letters. */
export function imageNameOf(name: string, direction: "horizontal" | "vertical"): string {
  return direction === "vertical" ? Array.from(name).slice(0, 8).join("") : name;
}

/**
 * A picture in a frame that never changes size: whether it is on its way, has come, or did not.
 */
export function createImageController(options: ImageOptions = {}): ImageController {
  const store = createStore<ImageState>(IDLE);
  const now = options.now ?? Date.now;
  const source = () => live(options.src) || undefined;
  const isFailed = () => source() !== undefined && store.getState().status === "failed";
  const isShown = () => source() !== undefined && !isFailed();
  const isRetryable = () => isFailed() && options.onRetry !== undefined;
  /** When its empty place was first seen. */
  let since = 0;
  let decoding: { picture: HTMLImageElement; src: string | undefined; current: string } | undefined;

  const loaded = (picture: unknown, late: boolean) => {
    const { naturalWidth = 0, naturalHeight = 0 } = (picture ?? {}) as Partial<HTMLImageElement>;
    noteSeen(source(), picture);
    updateStore(store, {
      status: "loaded",
      late,
      shape: naturalWidth > 0 && naturalHeight > 0 ? naturalWidth / naturalHeight : undefined,
    });
  };
  // A cached picture may be complete on arrival and still dispatch load. Wait only once, and
  // never let an earlier decode finish a different picture or undo an error.
  const ready = (picture: unknown, late: boolean) => {
    const element = picture as HTMLImageElement | null | undefined;
    if (
      store.getState().status === "loaded" ||
      !placeholderOf(live(options.placeholder)) ||
      !element?.decode
    )
      return loaded(picture, late);
    const src = source();
    const current = element.currentSrc;
    if (decoding?.picture === element && decoding.src === src && decoding.current === current)
      return;
    const request = { picture: element, src, current };
    decoding = request;
    const finish = () => {
      if (request !== decoding) return;
      decoding = undefined;
      if (src !== source() || current !== element.currentSrc || !isShown()) return;
      loaded(element, late || now() - since > AT_HAND);
    };
    // A browser can decline decode even for a usable image. The load event is then enough.
    element.decode().then(finish, finish);
  };
  const retry = () => {
    if (!isFailed()) return;
    store.setState(IDLE);
    options.onRetry?.();
  };
  const getFit = () => {
    const fit = live(options.fit ?? "auto");
    if (fit !== "auto") return fit;
    const frame = numberOf(live(options.ratio));
    const { shape } = store.getState();
    if (frame === undefined) return "cover";
    if (shape === undefined) return "contain";
    return Math.max(shape / frame, frame / shape) <= NEAR ? "cover" : "contain";
  };

  return {
    ...baseController(store),
    isShown,
    isFailed,
    isRetryable,
    getFit,
    appear: (picture) => {
      const element = picture as Partial<HTMLImageElement> | null | undefined;
      since = now();
      if (element?.complete && element.naturalWidth) return ready(element, false);
      updateStore(store, { status: "loading" });
      // It failed before anything listened, or is a drawing without a size: asked again, it says.
      if (element?.complete && element.setAttribute !== undefined)
        element.setAttribute("src", source() ?? "");
    },
    reset: () => {
      if (decoding && decoding.src !== source()) decoding = undefined;
      if (source() === undefined || isFailed()) store.setState(IDLE);
    },
    retry,
    getRootProps: () => {
      const state = source() === undefined ? undefined : store.getState().status;
      const placeholder =
        state && state !== "failed" ? placeholderOf(live(options.placeholder)) : undefined;
      return {
        attributes: {
          ...semanticPart("image", "root", { state }),
          "data-fit": getFit(),
          "data-placeholder": placeholder?.kind,
        },
        style: placeholder ? { "--wui-image-placeholder": placeholder.value } : undefined,
      };
    },
    getPictureProps: () => {
      const { status, late } = store.getState();
      const priority = live(options.priority ?? false);
      const src = source();
      const wasSeen = src !== undefined && seen.has(src);
      return {
        attributes: {
          ...semanticPart("image", "picture", { state: status }),
          "data-late": late ? "" : undefined,
          alt: live(options.alt) ?? "",
          // The source comes last: what is asked for follows from the others.
          loading: priority || wasSeen ? "eager" : live(options.loading ?? "lazy"),
          decoding: wasSeen ? "sync" : "async",
          fetchpriority: priority ? "high" : undefined,
          sizes: live(options.sizes),
          srcset: live(options.srcSet),
          src,
        },
        listeners: {
          load: (event) => {
            const before = store.getState();
            // A larger one that takes the place of the same picture is simply there.
            ready(
              event.currentTarget,
              before.status === "loaded" ? before.late : now() - since > AT_HAND,
            );
          },
          error: () => {
            decoding = undefined;
            store.setState({ ...IDLE, status: "failed" });
          },
        },
        style: { "object-fit": getFit(), "object-position": live(options.position) },
      };
    },
    getFallbackProps: () => {
      const alt = live(options.alt);
      return {
        attributes: {
          ...semanticPart("image", "fallback"),
          // A picture of something is still that without the picture, unless the button over it
          // says so; decoration stays unsaid.
          ...(alt && !isRetryable() ? { role: "img", "aria-label": alt } : { "aria-hidden": true }),
        },
      };
    },
    getRetryProps: () => ({
      attributes: { ...semanticPart("image", "retry"), type: "button" },
      // The button goes as the picture is asked for again.
      listeners: { click: (event) => removeKeepingFocus(event.currentTarget as Element, retry) },
    }),
    getLayerProps: () => ({ attributes: semanticPart("image", "layer") }),
    getBadgeProps: () => ({
      attributes: {
        ...semanticPart("image", "badge"),
        type: options.onBadge ? "button" : undefined,
      },
      listeners: options.onBadge ? { click: () => options.onBadge?.() } : undefined,
    }),
  };
}
