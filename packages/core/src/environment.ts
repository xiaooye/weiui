/*
 * `@weiui/core/environment`: what the page's environment says about the reader and the device, in
 * one place, for every runtime to ask instead of calling `matchMedia` here and there. Each fact has
 * a reader (`readEnvironment`) and a subscription (`subscribeEnvironment`), both safe on the server
 * and at import: nothing is read until asked, and with no window the answer is the fact's server
 * value (`serverEnvironment`), which is also what a runtime renders before hydration so the first
 * client render matches the server's.
 *
 * Capabilities, not platforms: the only platform fact is the one a keyboard shortcut needs (⌘ or
 * Ctrl), read from `navigator.userAgentData` with `navigator.platform` behind it, never the user
 * agent string. Core's controllers do not read these themselves: a runtime reads them and passes
 * them in (`reducedMotion: () => boolean`), so a controller stays a function of its options.
 */

/** The platform family a keyboard shortcut is written for. */
export type EnvironmentPlatform = "apple" | "other";

export interface EnvironmentFacts {
  /** `prefers-reduced-motion: reduce`. */
  reducedMotion: boolean;
  /** `prefers-reduced-transparency: reduce`. */
  reducedTransparency: boolean;
  /** `prefers-contrast`. */
  contrast: "no-preference" | "more" | "less" | "custom";
  /** `forced-colors: active` (Windows high contrast). */
  forcedColors: boolean;
  /** `prefers-color-scheme`. */
  colorScheme: "light" | "dark";
  /** The primary pointer's accuracy: `coarse` for a finger, `fine` for a mouse, `none`. */
  pointer: "coarse" | "fine" | "none";
  /** The primary pointer can hover. */
  hover: boolean;
  /** How much of the layout viewport's bottom an on-screen keyboard covers, in CSS pixels. */
  keyboardInset: number;
  /** Apple platforms write shortcuts with ⌘; the others with Ctrl. */
  platform: EnvironmentPlatform | "unknown";
}

export type EnvironmentFact = keyof EnvironmentFacts;

/**
 * What each fact is on the server, and in a runtime's first render: the most common answer, or
 * `unknown` where a guess would show the wrong thing (a shortcut).
 */
export const serverEnvironment: Readonly<EnvironmentFacts> = {
  reducedMotion: false,
  reducedTransparency: false,
  contrast: "no-preference",
  forcedColors: false,
  colorScheme: "light",
  pointer: "fine",
  hover: true,
  keyboardInset: 0,
  platform: "unknown",
};

/** The window a fact is read from: the page's own unless given another (an iframe's). */
export interface EnvironmentView {
  matchMedia?: (query: string) => {
    matches: boolean;
    addEventListener?: (type: "change", listener: () => void) => void;
    removeEventListener?: (type: "change", listener: () => void) => void;
  };
  innerWidth?: number;
  innerHeight?: number;
  visualViewport?: {
    width?: number;
    height: number;
    offsetTop: number;
    /** How much a pinch magnifies the page: 1 for none. */
    scale?: number;
    addEventListener(type: "resize" | "scroll", listener: () => void): void;
    removeEventListener(type: "resize" | "scroll", listener: () => void): void;
  } | null;
  navigator?: {
    platform?: string;
    userAgentData?: { platform?: string } | undefined;
  };
}

function pageView(): EnvironmentView | undefined {
  return typeof window === "undefined" ? undefined : (window as unknown as EnvironmentView);
}

/** Each media fact, as the queries that tell its values apart, first match wins. */
const MEDIA: {
  readonly [Fact in EnvironmentFact]?: readonly (readonly [string, EnvironmentFacts[Fact]])[];
} = {
  reducedMotion: [["(prefers-reduced-motion: reduce)", true]],
  reducedTransparency: [["(prefers-reduced-transparency: reduce)", true]],
  contrast: [
    ["(prefers-contrast: more)", "more"],
    ["(prefers-contrast: less)", "less"],
    ["(prefers-contrast: custom)", "custom"],
  ],
  forcedColors: [["(forced-colors: active)", true]],
  colorScheme: [["(prefers-color-scheme: dark)", "dark"]],
  pointer: [
    ["(pointer: coarse)", "coarse"],
    ["(pointer: fine)", "fine"],
    ["(pointer: none)", "none"],
  ],
  hover: [["(hover: hover)", true]],
};

/** What a media fact is when none of its queries matches. */
const UNMATCHED: Partial<EnvironmentFacts> = {
  reducedMotion: false,
  reducedTransparency: false,
  contrast: "no-preference",
  forcedColors: false,
  colorScheme: "light",
  pointer: "none",
  hover: false,
};

/** `Mac`, `iPhone`, `iPad`, `macOS`, `iOS`: an Apple platform. */
const APPLE = /mac|iphone|ipad|ipod|ios/i;

function platformOf(view: EnvironmentView): EnvironmentFacts["platform"] {
  const name = view.navigator?.userAgentData?.platform || view.navigator?.platform;
  if (!name) return "unknown";
  return APPLE.test(name) ? "apple" : "other";
}

/**
 * The on-screen keyboard's inset now (`readEnvironment("keyboardInset")`), by itself: what reads
 * only this (an open modal) brings none of the media facts with it.
 */
export function readKeyboardInset(view: EnvironmentView | undefined = pageView()): number {
  const visual = view?.visualViewport;
  if (visual === null || visual === undefined || view?.innerHeight === undefined) return 0;
  const { scale = 1 } = visual;
  // A pinch shows less of the page, which no keyboard covers: the height counts as unmagnified. The
  // widths, which a keyboard leaves alone, say by how much: iOS shrinks the window's sizes as well.
  const zoom =
    scale !== 1 && view.innerWidth && visual.width ? view.innerWidth / visual.width : scale;
  const lost = view.innerHeight - (visual.height * zoom + visual.offsetTop);
  return lost > 1 ? Math.round(lost) : 0;
}

/** Calls `listener` whenever the keyboard's inset may have changed, until what it returns is called. */
export function watchKeyboardInset(
  listener: () => void,
  view: EnvironmentView | undefined = pageView(),
): () => void {
  const visual = view?.visualViewport;
  if (visual === null || visual === undefined) return () => {};
  visual.addEventListener("resize", listener);
  visual.addEventListener("scroll", listener);
  return () => {
    visual.removeEventListener("resize", listener);
    visual.removeEventListener("scroll", listener);
  };
}

/** `fact` now; its server value with no window, or where the browser cannot tell. */
export function readEnvironment<Fact extends EnvironmentFact>(
  fact: Fact,
  view: EnvironmentView | undefined = pageView(),
): EnvironmentFacts[Fact] {
  if (view === undefined) return serverEnvironment[fact];
  if (fact === "platform") return platformOf(view) as EnvironmentFacts[Fact];
  if (fact === "keyboardInset") return readKeyboardInset(view) as EnvironmentFacts[Fact];
  const queries = MEDIA[fact] as readonly (readonly [string, EnvironmentFacts[Fact]])[];
  if (typeof view.matchMedia !== "function") return serverEnvironment[fact];
  for (const [query, value] of queries) if (view.matchMedia(query).matches) return value;
  return UNMATCHED[fact] as EnvironmentFacts[Fact];
}

/**
 * Calls `listener` whenever `fact` may have changed, until the returned function is called. A
 * fact that cannot change (the platform), or no window, subscribes to nothing.
 */
export function subscribeEnvironment(
  fact: EnvironmentFact,
  listener: () => void,
  view: EnvironmentView | undefined = pageView(),
): () => void {
  if (view === undefined) return () => {};
  if (fact === "keyboardInset") return watchKeyboardInset(listener, view);
  const queries = MEDIA[fact];
  if (queries === undefined || typeof view.matchMedia !== "function") return () => {};
  const lists = queries.map(([query]) => view.matchMedia?.(query));
  for (const list of lists) list?.addEventListener?.("change", listener);
  return () => {
    for (const list of lists) list?.removeEventListener?.("change", listener);
  };
}

/** Every fact now. */
export function readEnvironmentFacts(
  view: EnvironmentView | undefined = pageView(),
): EnvironmentFacts {
  const facts = { ...serverEnvironment };
  for (const fact of Object.keys(serverEnvironment) as EnvironmentFact[])
    (facts as Record<EnvironmentFact, unknown>)[fact] = readEnvironment(fact, view);
  return facts;
}
