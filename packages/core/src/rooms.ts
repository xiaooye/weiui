/*
 * Rooms: layout by the room a component stands in, not by the window. A room is an element with
 * `container: wui-room / inline-size` (`@weiui/css`, `utilities/rooms.css`). An application writes
 * `data-wui-room` on an element to make it one, and `data-wui-show-from="md"` or
 * `data-wui-show-until="md"` on what is shown only from that size up, or only below it.
 *
 * What lies over the end of a room (the shell's dock and player, the dock over a dialog that covers
 * the window, a phone's safe area) is as tall as `--wui-room-end`, a public token every room sets.
 * `data-wui-room-end` on an element keeps that much clear at its end (its `padding-block-end`).
 *
 * An element with `at` carries `data-at`, and the stylesheet says on it, for every size, whether
 * its room reaches it: `--wui-from-md` is invalid (so that `var()` takes its fallback) from that
 * size up and empty below it, `--wui-below-md` the other way round. The functions here write one
 * property's values, each inside the flags of the sizes it holds for, as one declaration: exactly
 * one of them is left standing. What a size leaves unset is resolved here, so the first paint and a
 * server's markup are already right.
 */
import { cssValue, gridLine, gridTracks } from "./dom";
import { SPACING_STEPS, type SpacingInset, type SpacingStep, spacingInset } from "./spacing";

/**
 * The inline size from which a size applies, in CSS pixels at the default text size (16px). The
 * stylesheet has them in rem (25, 40, 48, 64, 80, 96, 128): with a larger text a room has to be wider.
 */
export const ROOM_SIZES = {
  xs: 400,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
  "3xl": 2048,
} as const;

export type RoomSize = keyof typeof ROOM_SIZES;

/** Props by the size of the room: each size applies from its width up, over the smaller ones. */
export type At<P> = { readonly [Size in RoomSize]?: Readonly<Partial<P>> };

type Position =
  | "normal"
  | "stretch"
  | "start"
  | "end"
  | "center"
  | "self-start"
  | "self-end"
  | "baseline"
  | "first baseline"
  | "last baseline";
type FlexPosition = Position | "flex-start" | "flex-end";
type Distribution =
  "normal" | "start" | "end" | "center" | "space-between" | "space-around" | "space-evenly";

interface GapAndPadding {
  gap: SpacingStep;
  rowGap: SpacingStep;
  columnGap: SpacingStep;
  paddingInline: SpacingInset;
  paddingBlock: SpacingInset;
}

/** What a Grid's `at` may set. */
export type GridAt = At<
  GapAndPadding & {
    columns: number;
    templateColumns: string;
    templateRows: string;
    justifyItems: Position;
    alignItems: Position;
    justifyContent: Distribution | "stretch";
  }
>;

/** What a GridItem's `at` may set. */
export type GridItemAt = At<{
  column: string;
  row: string;
  columnSpan: number;
  rowSpan: number;
  justifySelf: Position | "auto";
  alignSelf: Position | "auto";
}>;

/** What a Stack's `at` may set. */
export type StackAt = At<
  GapAndPadding & {
    direction: "row" | "row-reverse" | "column" | "column-reverse";
    wrap: "nowrap" | "wrap" | "wrap-reverse";
    alignItems: FlexPosition;
    justifyContent: Distribution | "flex-start" | "flex-end";
  }
>;

/** What a StackItem's `at` may set. `basis` takes any CSS size as well (`"20rem"`). */
export type StackItemAt = At<{
  grow: number;
  shrink: number;
  basis: SpacingStep | "auto" | "content" | (string & {});
  alignSelf: FlexPosition | "auto";
}>;

/** The main size of a StackItem: a step of the spacing scale, a word of CSS, or any CSS size. */
export type StackItemBasis =
  SpacingStep | "auto" | "content" | "max-content" | "min-content" | "fit-content" | (string & {});

/** What a Button's `at` may set. */
export type ButtonAt = At<{ size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon" }>;

/** What a Heading's `at` may set. */
export type HeadingAt = At<{ size: 2 | 3 | 4 | 5 | "display" }>;

type Given = Readonly<Record<string, unknown>>;
type AnyAt = At<object> | null | undefined;
type Value = string | number | null | undefined;

const SIZES = Object.keys(ROOM_SIZES) as RoomSize[];

/** The sizes `at` says something for, smallest first. */
function given(at: AnyAt): [RoomSize, Given][] {
  if (typeof at !== "object" || at === null) return [];
  return SIZES.flatMap((size): [RoomSize, Given][] => {
    const props = at[size];
    return typeof props === "object" && props !== null ? [[size, props as Given]] : [];
  });
}

/** One property over the sizes: `own` below the first that sets it, and as it is if none does. */
function across(
  at: AnyAt,
  read: (props: Given) => string | undefined,
  own: string | undefined,
  initial: string,
): string | undefined {
  const steps = given(at).flatMap(([size, props]) => {
    const value = read(props);
    return value === undefined ? [] : [{ size, value }];
  });
  const first = steps[0];
  if (first === undefined) return own;
  return [
    `var(--wui-below-${first.size}, ${own ?? initial})`,
    ...steps.map(({ size, value }, index) => {
      const next = steps[index + 1];
      const held = next === undefined ? value : `var(--wui-below-${next.size}, ${value})`;
      return `var(--wui-from-${size}, ${held})`;
    }),
  ].join(" ");
}

const word = (value: unknown): string | undefined =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : cssValue(value as string);

/** A step of the spacing scale as its token; any other CSS size as written. */
const length = (value: unknown): string | undefined =>
  value !== "" && (SPACING_STEPS as readonly number[]).includes(Number(value ?? Number.NaN))
    ? spacingInset(Number(value))
    : word(value);

/** `data-at`: the sizes `at` names, which has the stylesheet say on the element which apply. */
export function atSizes(at: AnyAt): string | undefined {
  return (
    given(at)
      .map(([size]) => size)
      .join(" ") || undefined
  );
}

/** A grid's `grid-template-columns` or `-rows` over the sizes, from `gridTracks`' two props. */
export function atTracks(
  at: AnyAt,
  axis: "columns" | "rows",
  template: string | null | undefined,
  count: number | null | undefined,
): string | undefined {
  const templateName = axis === "columns" ? "templateColumns" : "templateRows";
  return across(
    at,
    (props) => gridTracks(props[templateName] as string, props[axis] as number),
    gridTracks(template, count),
    "none",
  );
}

/** A grid item's `grid-column` or `grid-row` over the sizes, from `gridLine`'s props. */
export function atLine(
  at: AnyAt,
  axis: "column" | "row",
  line: string | null | undefined,
  span: number | null | undefined,
  area?: string | null,
): string | undefined {
  const own = gridLine(line, span, area);
  if (cssValue(area) !== undefined) return own;
  return across(
    at,
    (props) => gridLine(props[axis] as string, props[`${axis}Span`] as number),
    own,
    "auto",
  );
}

/**
 * `row-gap` or `column-gap` over the sizes. The axis's own prop is used over `gap`, whichever size
 * gives it. Unset while `at` says nothing of it: the stylesheet has the component's own.
 */
export function atGap(
  at: AnyAt,
  axis: "rowGap" | "columnGap",
  own: Value,
  gap: Value,
): string | undefined {
  let set = length(own) !== undefined;
  const result = across(
    at,
    (props) => {
      const value = length(props[axis]);
      if (value !== undefined) set = true;
      return value ?? (set ? undefined : length(props.gap));
    },
    length(own) ?? length(gap),
    "normal",
  );
  return result?.startsWith("var(--wui-below-") ? result : undefined;
}

/** `padding-inline` or `padding-block` over the sizes, from `spacingInset`. */
export function atInset(
  at: AnyAt,
  name: "paddingInline" | "paddingBlock",
  own: SpacingInset | null | undefined,
): string | undefined {
  return across(at, (props) => spacingInset(props[name] as SpacingInset), spacingInset(own), "0px");
}

/**
 * A property the stylesheet sets from a `data-*` attribute, over the sizes: unset while `at` says
 * nothing of it. `initial` is what it is with neither.
 */
export function atValue(at: AnyAt, name: string, own: Value, initial: string): string | undefined {
  if (!given(at).some(([, props]) => length(props[name]) !== undefined)) return undefined;
  const read = name === "basis" ? length : word;
  return across(at, (props) => read(props[name]), read(own), initial);
}

/**
 * A StackItem's `flex-basis`: over the sizes, and a size of its own the stylesheet has no word for
 * (`"20rem"`); unset for the words and steps it has.
 */
export function atBasis(at: AnyAt, own: Value): string | undefined {
  const over = atValue(at, "basis", own, "auto");
  if (over !== undefined || own === undefined || own === null || own === "") return over;
  const listed =
    (SPACING_STEPS as readonly number[]).includes(Number(own)) ||
    ["auto", "content", "max-content", "min-content", "fit-content"].includes(String(own));
  return listed ? undefined : word(own);
}

/**
 * One of the values the stylesheet keeps for a component's sizes (`--wui-button-font-lg`), over the
 * sizes of the room; unset while `at` gives no size. `own` is the component's without one.
 */
export function atSize(at: AnyAt, own: Value, token: string): string | undefined {
  const read = (props: Given) => {
    const value = word(props.size);
    return value !== undefined && /^[a-z0-9]+$/.test(value) ? `var(${token}-${value})` : undefined;
  };
  if (!given(at).some(([, props]) => read(props) !== undefined)) return undefined;
  return across(at, read, read({ size: own }), "initial");
}

/** A property that is a number (`flex-grow`), over the sizes; its own as it is without `at`. */
export function atNumber(
  at: AnyAt,
  name: string,
  own: number | null | undefined,
  initial: string,
): string | number | undefined {
  return atValue(at, name, own, initial) ?? own ?? undefined;
}
