/*
 * The arithmetic of a long list: how many lanes there are, which one each row stands in and how far
 * down, which rows a view holds, and which one its reader is looking at. A list hands in the sizes
 * it was told and is told where its rows go: nothing here reads the page.
 *
 * Distances are pixels from the top of the list. A `RowsLayout` is never changed: what moves the
 * rows gives a new one.
 */

/** What tells a row from every other, wherever it stands. */
export type RowKey = string | number;

/** How the lanes of a list share its width. */
export interface LaneRule {
  /** How many there are, whatever the width. */
  lanes?: number;
  /** Without `lanes`: as many as are at least this wide. */
  minLaneWidth?: number;
  /** Without `lanes`: no more than this. */
  maxLanes?: number;
  /** The room between two of them. */
  gap: number;
}

/** How many lanes fit in `width`; 0 while the width that decides is not known. */
export function fitLanes(width: number, { lanes, minLaneWidth, maxLanes, gap }: LaneRule): number {
  if (lanes !== undefined) return Math.max(1, Math.floor(lanes));
  if (minLaneWidth === undefined) return 1;
  if (width <= 0) return 0;
  const fitting = Math.floor((width + gap) / Math.max(1, minLaneWidth + gap));
  return Math.max(1, Math.min(fitting, maxLanes ?? fitting));
}

export function laneWidthOf(width: number, lanes: number, gap: number): number {
  return lanes > 0 ? Math.max(0, (width - (lanes - 1) * gap) / lanes) : 0;
}

/** Rows that stand together: a heading, if they have one, and those up to the next heading. */
interface RowSection {
  /** The heading's index, or -1. */
  readonly heading: number;
  /** Whether that is a row like the others that takes every lane, and does not stay in view. */
  readonly wide?: boolean;
  readonly first: number;
  /** The indices of the other rows, lane by lane, from the top. */
  readonly lanes: readonly (readonly number[])[];
  readonly top: number;
  readonly bottom: number;
}

/** Where every row of a list stands. */
export interface RowsLayout {
  readonly keys: readonly RowKey[];
  readonly tops: readonly number[];
  readonly sizes: readonly number[];
  /** The lane of each row; a heading takes them all, and has 0. */
  readonly lanes: readonly number[];
  readonly laneCount: number;
  readonly sections: readonly RowSection[];
  readonly height: number;
  /**
   * How far below the top of the list its first row stands: 0, but for a while after rows above the
   * view turned out taller or shorter and the rows in view were held still (`holdRows`).
   */
  readonly lead: number;
  /** Whether its lanes were moved apart to hold the rows in view: they start level no more. */
  readonly uneven?: boolean;
}

export const NO_ROWS: RowsLayout = {
  keys: [],
  tops: [],
  sizes: [],
  lanes: [],
  laneCount: 0,
  sections: [],
  height: 0,
  lead: 0,
};

/** How the rows of a list stood as its reader left: they find them so again when they come back. */
export interface RowsStand {
  readonly layout: RowsLayout;
  /** Where the view began in it, and how wide it was. */
  readonly at: number;
  readonly width: number;
  /** The sizes the page has told of, and of several lanes the one each of those rows stood in. */
  readonly sizes: ReadonlyMap<RowKey, number>;
  readonly lanes: ReadonlyMap<RowKey, number>;
}

export interface PlaceRowsOptions {
  keys: readonly RowKey[];
  laneCount: number;
  rowGap: number;
  /** The height of a row: as measured, or as good a guess as there is. */
  sizeOf: (index: number) => number;
  /** The lane a row already stands in; one that has none goes to the shortest. */
  laneOf: (index: number) => number | undefined;
  /** Whether a row is a heading: it takes every lane, and the rows after it start level. */
  isHeading: (index: number) => boolean;
  /** Whether a row takes every lane, as a heading does, and goes with the others. */
  isWide?: (index: number) => boolean;
}

/** Lanes this close in length are level: the first of them takes the next row. */
const LEVEL = 0.5;

function shortestLane(ends: readonly number[]): number {
  let shortest = 0;
  for (let lane = 1; lane < ends.length; lane += 1)
    if ((ends[lane] ?? 0) < (ends[shortest] ?? 0) - LEVEL) shortest = lane;
  return shortest;
}

/**
 * How tall every row is, when all that are known are as tall as each other: covers on a shelf. Those
 * stand in the order of the list, whatever comes or goes between them.
 */
export function evenSize(
  count: number,
  sizeOf: (index: number) => number | undefined,
  isHeading: (index: number) => boolean,
): number | undefined {
  let size: number | undefined;
  for (let index = 0; index < count; index += 1) {
    const known = isHeading(index) ? undefined : sizeOf(index);
    if (known === undefined) continue;
    size ??= known;
    if (Math.abs(known - size) > LEVEL) return undefined;
  }
  return size;
}

/** Stands every row in its lane, one under the other. */
export function placeRows(options: PlaceRowsOptions): RowsLayout {
  const { keys, laneCount, rowGap, sizeOf, laneOf, isHeading, isWide } = options;
  if (keys.length === 0 || laneCount === 0) return { ...NO_ROWS, laneCount };
  const tops: number[] = [];
  const sizes: number[] = [];
  const lanes: number[] = [];
  const sections: {
    heading: number;
    wide?: boolean;
    first: number;
    lanes: number[][];
    top: number;
  }[] = [];
  /** Where the next row of each lane goes. */
  let ends = new Array<number>(laneCount).fill(0);
  const open = (heading: number, first: number, top: number, wide = false) =>
    sections.push({
      heading,
      wide,
      first,
      top,
      lanes: Array.from({ length: laneCount }, () => []),
    });
  for (let index = 0; index < keys.length; index += 1) {
    const size = Math.max(0, sizeOf(index));
    let lane = 0;
    const wide = isWide?.(index) === true;
    if (wide || isHeading(index)) {
      const top = Math.max(...ends);
      open(index, index, top, wide && !isHeading(index));
      tops.push(top);
      ends = ends.fill(top + size + rowGap);
    } else {
      if (index === 0) open(-1, 0, 0);
      const kept = laneOf(index);
      lane = kept !== undefined && kept < laneCount ? kept : shortestLane(ends);
      const top = ends[lane] ?? 0;
      tops.push(top);
      ends[lane] = top + size + rowGap;
      sections[sections.length - 1]?.lanes[lane]?.push(index);
    }
    sizes.push(size);
    lanes.push(lane);
  }
  const height = Math.max(...ends) - rowGap;
  return {
    keys,
    tops,
    sizes,
    lanes,
    laneCount,
    sections: sections.map((section, at) => ({
      ...section,
      bottom: (sections[at + 1]?.top ?? height + rowGap) - rowGap,
    })),
    height,
    lead: 0,
  };
}

/** The last entry of `count` for which `holds` is true, when it is true up to one and false after. */
function lastWhere(count: number, holds: (index: number) => boolean): number {
  let low = 0;
  let high = count;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (holds(middle)) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

const topOf = (layout: RowsLayout, index: number) => layout.tops[index] ?? 0;
const sizeOf = (layout: RowsLayout, index: number) => layout.sizes[index] ?? 0;
const endOf = (layout: RowsLayout, index: number) => topOf(layout, index) + sizeOf(layout, index);

/** The section `top` falls in: the last that begins at or above it, or the first. */
function sectionAt(layout: RowsLayout, top: number): number {
  const { sections } = layout;
  return Math.max(
    0,
    lastWhere(sections.length, (at) => (sections[at]?.top ?? 0) <= top),
  );
}

/** The section the row `index` is in. */
function sectionOf(layout: RowsLayout, index: number): number {
  const { sections } = layout;
  return Math.max(
    0,
    lastWhere(sections.length, (at) => (sections[at]?.first ?? 0) <= index),
  );
}

/** The heading the row `index` stands under, if there is one. */
export function headingOver(layout: RowsLayout, index: number): number | undefined {
  const { heading = -1, wide } = layout.sections[sectionOf(layout, index)] ?? {};
  return heading < 0 || wide || heading === index ? undefined : heading;
}

/** The place in `lane` of its first row that reaches below `top`. */
const firstBelow = (layout: RowsLayout, lane: readonly number[], top: number) =>
  lastWhere(lane.length, (at) => endOf(layout, lane[at] ?? 0) <= top) + 1;

/**
 * The rows that reach into the band between `from` and `to`, in the order of the list, with the
 * heading of each section that does: it stays at the top of the view for as long.
 */
export function rowsIn(layout: RowsLayout, from: number, to: number): number[] {
  const found: number[] = [];
  const { sections } = layout;
  for (let at = sectionAt(layout, from); at < sections.length; at += 1) {
    const section = sections[at];
    if (section === undefined || section.top >= to) break;
    if (section.bottom <= from) continue;
    if (section.heading >= 0 && (!section.wide || endOf(layout, section.heading) > from))
      found.push(section.heading);
    for (const lane of section.lanes)
      for (let row = firstBelow(layout, lane, from); row < lane.length; row += 1) {
        const index = lane[row] ?? 0;
        if (topOf(layout, index) >= to) break;
        found.push(index);
      }
  }
  return found.sort((a, b) => a - b);
}

/** What shows less of itself than this, in pixels, is out of view: a browser rounds where it is. */
export const SLIVER = 1;

/** The first row of each lane that shows at `top`, past those `gone` says are no more. */
function rowsAt(
  layout: RowsLayout,
  top: number,
  gone: (index: number) => boolean = () => false,
): (number | undefined)[] {
  const section = layout.sections[sectionAt(layout, top)];
  return (section?.lanes ?? []).map((lane) =>
    lane.slice(firstBelow(layout, lane, top)).find((index) => !gone(index)),
  );
}

/**
 * The row a reader is looking at when the view begins at `top`: the first of the list that still
 * shows there, a heading only while it is where it stands, or the last one past their end.
 */
export function rowAt(layout: RowsLayout, top: number): number | undefined {
  const from = top + SLIVER;
  const at = sectionAt(layout, from);
  const section = layout.sections[at];
  if (section === undefined) return undefined;
  if (section.heading >= 0 && endOf(layout, section.heading) > from) return section.heading;
  const rows = rowsAt(layout, from).filter((index) => index !== undefined);
  if (rows.length > 0) return Math.min(...rows);
  return layout.sections[at + 1]?.first ?? layout.keys.length - 1;
}

/** The same rows moved by one distance for each section above, in and below `at`. */
function moveRows(
  layout: RowsLayout,
  at: number,
  above: number,
  inLanes: readonly number[],
): RowsLayout {
  const { sections } = layout;
  const section = sections[at];
  if (section === undefined) return layout;
  const next = sections[at + 1]?.first ?? layout.keys.length;
  const heading = section.heading >= 0 ? section.first + 1 : section.first;
  // What stands under the section goes where its longest lane now ends.
  const ends = (by: (lane: number) => number) =>
    section.lanes.map((lane, index) => {
      const last = lane[lane.length - 1];
      return last === undefined ? Number.NEGATIVE_INFINITY : endOf(layout, last) + by(index);
    });
  const held = section.lanes.some((lane) => lane.length > 0);
  const below = held
    ? Math.max(...ends((lane) => inLanes[lane] ?? above)) - Math.max(...ends(() => 0))
    : above;
  const byOf = (index: number) => {
    if (index < heading) return above;
    return index < next ? (inLanes[layout.lanes[index] ?? 0] ?? above) : below;
  };
  return {
    ...layout,
    tops: layout.tops.map((top, index) => top + byOf(index)),
    sections: sections.map((each, index) => ({
      ...each,
      top: each.top + (index <= at ? above : below),
      bottom: each.bottom + (index < at ? above : below),
    })),
    height: layout.height + below,
    lead: layout.lead + above,
    uneven: layout.uneven || inLanes.some((each) => each !== inLanes[0]),
  };
}

/** The rows moved as one, so that the first of them is at the top of the list again. */
export function settleRows(layout: RowsLayout): RowsLayout {
  const by = -layout.lead;
  return by === 0
    ? layout
    : moveRows(layout, layout.sections.length - 1, by, new Array(layout.laneCount).fill(by));
}

/**
 * The rows of `after` where a reader of `before` sees no difference: what stood at `top`, the start
 * of the view, stands there still, and what became taller or shorter above it, came or went, is
 * taken up out of view. The first row is then off the top of the list by `lead`, until the view is
 * scrolled by as much (`settleRows`).
 *
 * Each lane holds its own first row in view. `room` is how far above the view its section has to
 * begin for that: nearer, the lanes start level again, and only the row the reader looks at holds.
 */
export function holdRows(
  before: RowsLayout,
  after: RowsLayout,
  top: number,
  room: number,
): RowsLayout {
  if (before === after || before.keys.length === 0 || after.keys.length === 0) return after;
  const first = before.sections[0]?.top ?? 0;
  // The reader is still above the list: it begins where it did.
  if (top <= first) return after;
  const places =
    before.keys === after.keys ? undefined : new Map(after.keys.map((key, index) => [key, index]));
  /** Where a row of `before` is in `after`, if it is there still. */
  const placeOf = (index: number) => (places ? places.get(before.keys[index] ?? "") : index);
  const looked = rowAt(before, top);
  if (looked === undefined) return after;
  const rows = rowsAt(before, top, (index) => placeOf(index) === undefined);
  const lanes = rows.filter((index) => index !== undefined);
  const anchor = placeOf(looked) === undefined ? Math.min(...lanes) : looked;
  const anchored = Number.isFinite(anchor) ? placeOf(anchor) : undefined;
  if (anchored === undefined) return after;
  const by = topOf(before, anchor) - topOf(after, anchored);
  const at = sectionOf(after, anchored);
  const section = after.sections[at];
  const near = section === undefined || section.top + by > top - room;
  const level = near || before.laneCount !== after.laneCount;
  const inLanes = new Array<number>(after.laneCount).fill(by);
  if (!level)
    for (const index of lanes) {
      const place = placeOf(index);
      if (place === undefined || sectionOf(after, place) !== at) continue;
      const lane = after.lanes[place] ?? 0;
      if (lane === before.lanes[index]) inLanes[lane] = topOf(before, index) - topOf(after, place);
    }
  return by === 0 && inLanes.every((each) => each === 0) ? after : moveRows(after, at, by, inLanes);
}

/** Where a key takes a reader from one row: along its lane, across to another, a screen, an end. */
export type RowMove = "up" | "down" | "before" | "after" | "pageUp" | "pageDown" | "first" | "last";

/** The row of `lane` whose middle is nearest to `at`. */
function nearestIn(
  layout: RowsLayout,
  lane: readonly number[] | undefined,
  at: number,
): number | undefined {
  const middle = (index: number) => topOf(layout, index) + sizeOf(layout, index) / 2;
  let nearest: number | undefined;
  for (const index of lane ?? [])
    if (nearest === undefined || Math.abs(middle(index) - at) < Math.abs(middle(nearest) - at))
      nearest = index;
  return nearest;
}

/**
 * The row a move leads to from `index`, or `undefined` where there is none that way. Headings are
 * passed over: there is nothing on them to open. `page` is the height of a screen.
 */
export function rowBeside(
  layout: RowsLayout,
  index: number,
  move: RowMove,
  page: number,
): number | undefined {
  const { sections } = layout;
  const at = sectionOf(layout, index);
  const lane = layout.lanes[index] ?? 0;
  const own = sections[at]?.lanes[lane] ?? [];
  /** The row across all lanes this one stands under. */
  const over =
    sections[at]?.wide && sections[at].heading !== index ? sections[at].heading : undefined;
  const middle = topOf(layout, index) + sizeOf(layout, index) / 2;
  /** The next section that way with a row in it: its row in this lane, else its nearest. */
  const beyond = (way: 1 | -1) => {
    for (let next = at + way; next >= 0 && next < sections.length; next += way) {
      const section = sections[next];
      if (way === 1 && section?.wide) return section.heading;
      const rows = section?.lanes[lane]?.length ? section.lanes[lane] : section?.lanes.flat();
      const found = nearestIn(layout, rows, middle);
      if (found !== undefined) return found;
      if (section?.wide) return section.heading;
    }
    return undefined;
  };
  switch (move) {
    case "up":
      return own[own.indexOf(index) - 1] ?? over ?? beyond(-1);
    case "down":
      return own[own.indexOf(index) + 1] ?? beyond(1);
    case "before":
      return nearestIn(layout, sections[at]?.lanes[lane - 1], middle);
    case "after":
      return nearestIn(layout, sections[at]?.lanes[lane + 1], middle);
    case "first":
    case "last": {
      const rows = (move === "first" ? sections : [...sections].reverse())
        .map((section) => [...(section.wide ? [section.heading] : []), ...section.lanes.flat()])
        .find((each) => each.length > 0);
      return rows && (move === "first" ? Math.min(...rows) : Math.max(...rows));
    }
    default: {
      const way = move === "pageDown" ? 1 : -1;
      const next = rowBeside(layout, index, way === 1 ? "down" : "up", page);
      if (next === undefined) return undefined;
      const to = middle + way * page;
      const rows = rowsIn(layout, Math.min(middle, to), Math.max(middle, to)).filter(
        (each) =>
          layout.lanes[each] === lane &&
          !sections.some(({ heading, wide }) => heading === each && !wide),
      );
      const far = nearestIn(layout, rows, to);
      // A row as tall as the screen is still left for the one after it.
      return far === undefined || far === index ? next : far;
    }
  }
}

/**
 * Where a view that begins at `at` and is `height` tall has to begin to show what stands between
 * `top` and `bottom`: where it is, or the least away from there; the top of it, when it is taller.
 */
export function revealFrom(at: number, height: number, top: number, bottom: number): number {
  if (top < at || bottom - top > height) return top;
  return bottom > at + height ? bottom - height : at;
}
