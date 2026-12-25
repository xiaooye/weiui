/*
 * The arithmetic of an application's shell: which of its six layouts a window gets, how much room
 * each part of its frame takes, how wide a pane is, and how far a width has come. Nothing here
 * reads the page; every size is in pixels.
 */
import { clamp } from "./controllers/shared";

/**
 * The layouts of a shell, from one column on a phone (`phone`), or on one held on its side
 * (`phone-wide`), to columns side by side on a wide screen.
 */
export type AppShellLayout = "phone" | "phone-wide" | "tablet" | "narrow" | "desk" | "wide";

/** Where one layout ends and the next begins. */
export interface AppShellBreakpoints {
  /** Narrower than this is a phone. @default 640 */
  tablet: number;
  /** From here a list and what it opens stand side by side. @default 912 */
  narrow: number;
  /** From here the places of a page are a column of their own. @default 1280 */
  desk: number;
  /** From here the navigation has its words beside its icons. @default 1680 */
  wide: number;
  /** A touch screen whose shorter side is no longer than this is a phone, held either way. @default 600 */
  touch: number;
  /** A phone that is less high than this, and wider than high, is one held on its side. @default 480 */
  short: number;
}

export const APP_SHELL_BREAKPOINTS: Readonly<AppShellBreakpoints> = {
  tablet: 640,
  narrow: 912,
  desk: 1280,
  wide: 1680,
  touch: 600,
  short: 480,
};

/** What a shell measures: the window's, the content's and the top pane's. */
export interface AppShellWidths<Value = number> {
  window: Value;
  main: Value;
  pane: Value;
}

/** The lines a width is told at: it changes for the shell's readers only as it passes one. */
export const APP_SHELL_WIDTH_STEPS: Readonly<AppShellWidths<readonly number[]>> = {
  window: [1000],
  main: [560, 620, 1000, 1188],
  pane: [700, 760, 1100],
};

/** The furthest of `lines` a width has come to: 0 before the first of them. */
export function widthStep(width: number, lines: readonly number[]): number {
  return lines.reduce((furthest, line) => (width >= line && line > furthest ? line : furthest), 0);
}

const ROOMIER: readonly AppShellLayout[] = ["phone", "tablet", "narrow", "desk", "wide"];

/**
 * The layout of a window. Coming from `last`, one with less room is taken at once, and one with
 * more only `hysteresis` past its line, so that a window dragged along a line does not flicker.
 */
export function appShellLayout(
  { width, height, touch }: { width: number; height: number; touch: boolean },
  at: Readonly<AppShellBreakpoints>,
  hysteresis: number,
  last?: AppShellLayout,
): AppShellLayout {
  const lines = [at.tablet, at.narrow, at.desk, at.wide];
  const roomFor = (room: number) => lines.filter((line) => room >= line).length;
  const before = last === undefined ? lines.length : Math.max(0, ROOMIER.indexOf(last));
  const now = Math.max(roomFor(width - hysteresis), Math.min(roomFor(width), before));
  if (now > 0 && !(touch && Math.min(width, height) <= at.touch)) return ROOMIER[now] ?? "wide";
  const short = at.short + (last === "phone-wide" ? hysteresis : 0);
  // Wider than high as well: a keyboard leaves an upright phone less high than one on its side.
  return height < short && width > height ? "phone-wide" : "phone";
}

/**
 * How the places of a page are drawn: a column beside the content, a row over it, or on a phone a
 * row in the content itself, which stays at its top.
 */
export type AppShellIndexForm = "column" | "row" | "tabs";

export function appShellIndexForm(
  layout: AppShellLayout,
  presentation: "auto" | "row",
): AppShellIndexForm {
  if (layout === "phone") return "tabs";
  return presentation === "auto" && (layout === "desk" || layout === "wide") ? "column" : "row";
}

/** Which parts of the frame there are. */
export interface AppShellParts {
  nav: boolean;
  bar: boolean;
  /** What the player stands in, and whether it has something to play. */
  dock: boolean;
  player: boolean;
  /** What a phone shows in place of the navigation. */
  actions: boolean;
  index: AppShellIndexForm | undefined;
}

/** The room each part of the frame takes; 0 for one that is not there. */
export interface AppShellFrame {
  /** The width of the navigation beside the content. */
  nav: number;
  /** The height of the row over everything beside the navigation. */
  bar: number;
  /** The places: their width as a column, their height as a row over the content. */
  column: number;
  row: number;
  /** The height of the player. */
  player: number;
  /** The height of the navigation, or of what is in its place, at the bottom of a phone's dock. */
  base: number;
  /** The width of a list that a pane stands beside; 0 where a pane covers it. */
  list: number;
}

const BESIDE: Readonly<Record<AppShellLayout, readonly [nav: number, list: number]>> = {
  phone: [0, 0],
  "phone-wide": [66, 0],
  tablet: [82, 0],
  narrow: [82, 400],
  desk: [90, 440],
  wide: [230, 480],
};

export function appShellFrame(
  layout: AppShellLayout,
  { nav, bar, dock, player, actions, index, solo }: AppShellParts & { solo: boolean },
): AppShellFrame {
  const [beside, list] = BESIDE[layout];
  const upright = layout === "phone";
  const standing = !upright && layout !== "phone-wide";
  const roomy = layout === "desk" || layout === "wide";
  // Beside the screen of a phone on its side the player and the actions stand in one strip with it.
  const strip = nav || (!standing && (player || actions));
  return {
    nav: strip && !solo ? beside : 0,
    bar: standing && bar && !solo ? (roomy ? 76 : 68) : 0,
    column: index === "column" ? 312 : 0,
    row: index === "row" ? 56 : 0,
    // Beside a list it is there with nothing to play as well.
    player: solo ? 0 : standing && dock ? (roomy ? 88 : 82) : upright && player ? 60 : 0,
    base: upright && (nav || actions) && !solo ? 60 : 0,
    list,
  };
}

/**
 * What a pane is for: `read` stands beside a list, `look` and `side` lie over the end of the
 * content, a wide one and a narrow one, `stay` is a column that is always there, `page` takes the
 * place of the content and leaves the column of its places, and `full` lies over everything but the
 * navigation and the player.
 */
export type AppShellPaneKind = "read" | "look" | "side" | "stay" | "page" | "full";

/** Where the lanes of a list end, each from the start of the content, and the room between two. */
export interface AppShellLanes {
  ends: readonly number[];
  gap: number;
}

/** The narrowest and the widest of each pane. `stay` leaves this much of the content beside it. */
const LOOK = [640, 1180] as const;
const SIDE = [440, 660] as const;
const STAY = [440, 560] as const;
const STAY_LEAVES = 1100;

/**
 * How wide a pane is in a content area of `room`, whose list keeps `list` beside a pane;
 * `undefined` for one that covers all of it. The edge of `look` and `side` falls in the middle of
 * the gap between two lanes, so that what stays in sight is whole lanes.
 */
export function appShellPaneWidth(
  kind: AppShellPaneKind,
  room: number,
  list: number,
  lanes?: AppShellLanes,
): number | undefined {
  if (list === 0 || kind === "page" || kind === "full") return undefined;
  if (kind === "read") return room - list;
  if (kind === "stay") return clamp(room - STAY_LEAVES, ...STAY);
  // One edge for each gap, the widest pane first.
  const edges = (lanes?.ends ?? [])
    .slice(0, -1)
    .map((end) => Math.round(room - end - (lanes?.gap ?? 0) / 2));
  const within = ([least, most]: readonly [number, number]) =>
    edges.filter((width) => width >= least && width <= most);
  return kind === "look" ? within(LOOK)[0] : (within(SIDE).pop() ?? SIDE[0]);
}

/**
 * The room a pane that stands beside the content takes from it (`read`, `stay`), as a CSS length
 * in the shell's own width: `appShellPaneWidth`, without the page's size.
 */
export function appShellBeside(kind: AppShellPaneKind | undefined, frame: AppShellFrame): string {
  const before = frame.nav + frame.column;
  if (frame.list === 0) return "0px";
  if (kind === "read") return `calc(100% - ${before + frame.list}px)`;
  if (kind !== "stay") return "0px";
  return `clamp(${STAY[0]}px, 100% - ${before + STAY_LEAVES}px, ${STAY[1]}px)`;
}
