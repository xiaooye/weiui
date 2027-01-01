import { semanticPart, type WeiDOMProps } from "../dom";
import {
  type LocalizedOptions,
  type LyricsStrings,
  localizedStrings,
  lyricsStrings,
} from "../i18n";
import { allowsMotion } from "../motion-preference";
import { createPlayClock } from "../play-clock";
import { createStore } from "../store";
import { baseController, type Controller, type Live, live, updateStore } from "./shared";

/** A word, or a sign, of a line, and when it is sung. */
export interface LyricsWord {
  /** Unique among the words of its line. @default its place */
  id?: string;
  text: string;
  /** In seconds. */
  at: number;
  /** @default as the next word begins */
  until?: number;
}
export interface LyricsLine {
  /** Unique among the lines. @default its place */
  id?: string;
  text: string;
  /** When it is sung, in seconds; without it the line only stands there. */
  at?: number;
  /** The same in another language, under it. */
  translation?: string;
  /** Its words, each lit as it is sung. Together they are its text. */
  words?: readonly LyricsWord[];
}
export interface LyricsState {
  /** Whether the line that is sung stays where the eye is: not once the reader has scrolled. */
  following: boolean;
}
export interface LyricsOptions extends LocalizedOptions<LyricsStrings> {
  /** The lines, in the order they are sung. */
  lines: Live<readonly LyricsLine[] | undefined>;
  /** Where the song was, in seconds, as it last started, stopped or jumped. */
  position?: Live<number | undefined>;
  /** How fast it goes: 1 while it plays, 0 while it stands. It goes on by itself. @default 0 */
  rate?: Live<number | undefined>;
  /** Which one plays: with another the clock is set anew, though it begins where the last one did. */
  trackKey?: Live<string | number | undefined>;
  /** How much later than it says each line is sung, in seconds; earlier below 0. @default 0 */
  offset?: Live<number | undefined>;
  /** How far down the view the line that is sung stays, from 0 to 1. @default 0.4 */
  eye?: Live<number | undefined>;
  /** What it is, for a screen reader. @default the strings table's */
  label?: Live<string | undefined>;
  /** Called with where a line is sung, in seconds, as it is pressed: a line is a button then. */
  onSeek?: (position: number) => void;
  onFollowChange?: (following: boolean) => void;
  /**
   * The place of the line a reader looked for, from 0: brought to where the eye is, and marked. The
   * line that is sung is let go of.
   */
  foundLine?: Live<number | undefined>;
  /**
   * Called with the place of the line a reader has scrolled to where the eye is, which is marked, to
   * play from there; with none once the line that is sung is followed again.
   */
  onEyeLineChange?: (line: number | undefined) => void;
}
export interface LyricsController extends Controller<LyricsState> {
  /** Whether any line says when it is sung. */
  isTimed(): boolean;
  /** Whether a press on `line` goes there. */
  canSeek(line: LyricsLine): boolean;
  /** What it goes by: the same list until its owner gives something else. */
  getRules(): readonly unknown[];
  /** For a runtime to call with what scrolls, once on the page. Returns what stops it. */
  watch(viewport: unknown): () => void;
  /** For a runtime to call as `getRules` changes: goes on from there. */
  sync(): void;
  /** For a runtime to call as `foundLine` changes: brings it to where the eye is. */
  showFound(): void;
  /** Back to the line that is sung, and with it from there on. */
  resume(): void;
  getRootProps(): WeiDOMProps;
  /** What scrolls. */
  getViewportProps(): WeiDOMProps;
  getLineProps(line: LyricsLine): WeiDOMProps;
  getWordProps(): WeiDOMProps;
  getTranslationProps(): WeiDOMProps;
  /** The button back to the line that is sung. */
  getResumeProps(): WeiDOMProps;
}

const COMPONENT = "lyrics";
/** The keys that scroll. */
const SCROLLS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);

/**
 * The words of a song. The runtime draws the lines once; which one is sung, and how far, is marked on
 * the page from here, by one timer for the next line and the browser's own animations for the words.
 */
export function createLyricsController(options: LyricsOptions): LyricsController {
  const text = localizedStrings(lyricsStrings, options);
  const store = createStore<LyricsState>({ following: true });
  const clock = createPlayClock();
  const lines = () => live(options.lines) ?? [];
  const startOf = (line: LyricsLine | undefined) =>
    line?.at === undefined ? undefined : line.at + (live(options.offset) ?? 0);

  let viewport: HTMLElement | undefined;
  let current = -1;
  let running: Animation[] = [];
  const elementAt = (index: number) =>
    viewport?.querySelectorAll<HTMLElement>('[data-part="line"]')[index];

  /** Brings a line to where the eye is: one look at the page for each. */
  const show = (line: HTMLElement | undefined, instantly = false) => {
    if (!viewport || !line) return;
    const eye = live(options.eye) ?? 0.4;
    viewport.scrollTo?.({
      top: line.offsetTop + line.offsetHeight / 2 - viewport.clientHeight * eye,
      behavior: instantly || !allowsMotion(viewport) ? "instant" : "smooth",
    });
  };
  const center = (instantly = false) => {
    if (store.getState().following) show(elementAt(current), instantly);
  };

  /* The line at the eye: the browser says which one crosses there, with nothing read as it scrolls. */
  let eyed: HTMLElement | undefined;
  let watcher: IntersectionObserver | undefined;
  const markEye = (on: boolean) => {
    if (!options.onEyeLineChange) return;
    for (const line of viewport?.querySelectorAll("[data-eye]") ?? [])
      if (!on || line !== eyed) line.removeAttribute("data-eye");
    if (!on || !eyed) return options.onEyeLineChange(undefined);
    eyed.setAttribute("data-eye", "");
    const all = viewport?.querySelectorAll('[data-part="line"]') ?? [];
    options.onEyeLineChange(Array.from(all).indexOf(eyed));
  };
  const watchEye = () => {
    watcher?.disconnect();
    watcher = undefined;
    const Observer = viewport?.ownerDocument.defaultView?.IntersectionObserver;
    if (!viewport || !Observer || !options.onEyeLineChange) return;
    const eye = (live(options.eye) ?? 0.4) * 100;
    watcher = new Observer(
      (entries) => {
        const found = entries.filter((entry) => entry.isIntersecting).pop();
        if (!found || found.target === eyed) return;
        eyed = found.target as HTMLElement;
        if (!store.getState().following) markEye(true);
      },
      { root: viewport, rootMargin: `${-eye}% 0px ${eye - 99}% 0px` },
    );
    for (const line of viewport.querySelectorAll('[data-part="line"]')) watcher.observe(line);
  };

  /** The words not sung yet are fainter: each is lit in its time by the browser. */
  const light = () => {
    for (const animation of running) animation.cancel();
    running = [];
    const line = lines()[current];
    const words = elementAt(current)?.querySelectorAll<HTMLElement>('[data-part="word"]');
    if (!line?.words?.length || !words?.length) return;
    const offset = live(options.offset) ?? 0;
    const rate = live(options.rate) ?? 0;
    const now = clock.now() - offset;
    for (const [index, word] of line.words.entries()) {
      const element = words[index];
      if (!element?.animate) continue;
      const until = word.until ?? line.words[index + 1]?.at ?? word.at + 0.4;
      const duration = Math.max(1, (until - word.at) * 1000);
      const animation = element.animate([{ opacity: 0.4 }, { opacity: 1 }], {
        duration,
        fill: "both",
      });
      animation.currentTime = (now - word.at) * 1000;
      if (rate > 0) animation.playbackRate = rate;
      else animation.pause();
      running.push(animation);
    }
  };
  const tick = () => {
    const now = clock.now() + 0.004;
    const all = lines();
    let found = -1;
    let next: number | undefined;
    for (const [index, line] of all.entries()) {
      const at = startOf(line);
      if (at === undefined) continue;
      if (at <= now) found = index;
      else {
        next = at;
        break;
      }
    }
    if (found !== current) {
      const was = elementAt(current);
      was?.removeAttribute("data-current");
      was?.removeAttribute("aria-current");
      const first = current < 0;
      current = found;
      const line = elementAt(found);
      line?.setAttribute("data-current", "");
      line?.setAttribute("aria-current", "true");
      light();
      center(first);
    }
    if (next !== undefined) clock.at(next, tick);
  };
  const follow = (following: boolean) => {
    if (store.getState().following === following) return;
    updateStore(store, { following });
    options.onFollowChange?.(following);
    markEye(!following);
  };

  let rules: readonly unknown[] = [];
  /** What the clock was last set by, and the lines the eye is watched among. */
  let given: { position: number; rate: number; key: unknown } | undefined;
  let watched: readonly LyricsLine[] | undefined;
  const getRules = () => {
    const next = [
      options.lines,
      options.position,
      options.rate,
      options.offset,
      options.trackKey,
    ].map((each) => live(each as Live<unknown>));
    if (next.some((each, index) => each !== rules[index]) || rules.length === 0) rules = next;
    return rules;
  };
  const isTimed = () => lines().some((line) => line.at !== undefined);

  return {
    ...baseController(store),
    isTimed,
    canSeek: (line) => options.onSeek !== undefined && line.at !== undefined && line.text !== "",
    getRules,
    watch: (element) => {
      const node = element as HTMLElement | null | undefined;
      if (typeof node?.addEventListener !== "function") return () => {};
      viewport = node;
      /** Only what the reader does lets go of the line: a scroll of our own does not. */
      const left = (event: Event) => {
        if (!isTimed()) return;
        const { key } = event as KeyboardEvent;
        if (event.type === "keydown" && !SCROLLS.has(key)) return;
        // A press on what scrolls itself, beside what it holds, is one on its scroll bar.
        if (event.type === "pointerdown") {
          const { offsetX } = event as PointerEvent;
          if (event.target !== node || offsetX < node.clientWidth) return;
        }
        follow(false);
      };
      const kinds = ["wheel", "touchmove", "keydown", "pointerdown"];
      for (const kind of kinds) node.addEventListener(kind, left, { passive: true });
      return () => {
        for (const kind of kinds) node.removeEventListener(kind, left);
        watcher?.disconnect();
        watcher = undefined;
        watched = undefined;
        eyed = undefined;
        clock.stop();
        for (const animation of running) animation.cancel();
        running = [];
        viewport = undefined;
        current = -1;
      };
    },
    sync: () => {
      const [position, rate] = [live(options.position) ?? 0, live(options.rate) ?? 0];
      // Only a start, a stop or a jump sets it: other lines, or another offset, come as it goes on.
      const key = live(options.trackKey);
      if (given?.position !== position || given.rate !== rate || given.key !== key)
        clock.set(position, rate);
      // Another song is gone along with from its start, wherever the reader was in the last one.
      if (given && given.key !== key) follow(true);
      given = { position, rate, key };
      if (watched !== lines()) {
        watched = lines();
        watchEye();
      }
      // Other lines may stand in the places of these.
      const line = elementAt(current);
      if (line && !line.hasAttribute("data-current")) current = -1;
      const was = current;
      tick();
      if (was === current) light();
    },
    showFound: () => {
      const place = live(options.foundLine);
      for (const line of viewport?.querySelectorAll("[data-found]") ?? [])
        line.removeAttribute("data-found");
      const line = place === undefined ? undefined : elementAt(place);
      if (!line) return;
      line.setAttribute("data-found", "");
      if (isTimed()) follow(false);
      show(line);
    },
    resume: () => {
      follow(true);
      center();
    },
    getRootProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "root"), "data-timed": isTimed() ? "" : undefined },
    }),
    getViewportProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "viewport"),
        role: "region",
        "aria-label": live(options.label) || text.strings().label,
        tabindex: 0,
      },
    }),
    getLineProps: (line) => {
      const at = startOf(line);
      const press = options.onSeek !== undefined && at !== undefined && line.text !== "";
      return {
        attributes: {
          ...semanticPart(COMPONENT, "line"),
          ...(press ? { type: "button" } : {}),
        },
        ...(press
          ? {
              listeners: {
                click: () => {
                  options.onSeek?.(Math.max(0, at));
                  follow(true);
                },
              },
            }
          : {}),
      };
    },
    getWordProps: () => ({ attributes: semanticPart(COMPONENT, "word") }),
    getTranslationProps: () => ({ attributes: semanticPart(COMPONENT, "translation") }),
    getResumeProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "resume"), type: "button" },
      listeners: {
        click: () => {
          follow(true);
          center();
        },
      },
    }),
  };
}
