/*
 * The three fields format 1.2 adds to a node, checked: `at` (props by the size of the room), `show`
 * (shown only in some rooms) and `motion` (how it comes, goes and moves). The first two belong to a
 * catalog with `layout: true`, the third to one with `motion: true`.
 */

import type { Catalog } from "./catalog/catalog";
import type { CatalogComponent, PropDef, PropType } from "./catalog/types";
import type { GenAt, GenError, GenMotion, GenShow, JsonValue, RoomSize } from "./format";
import { genError, ROOM_SIZE_NAMES } from "./format";
import { defineOwn, hasOwn, isPlainObject } from "./json";

/** What `at` may set, by component. Each value is checked as the component's own prop is. */
export const AT_PROPS: Readonly<Record<string, readonly string[]>> = {
  Grid: [
    "columns",
    "templateColumns",
    "templateRows",
    "gap",
    "rowGap",
    "columnGap",
    "paddingInline",
    "paddingBlock",
    "justifyItems",
    "alignItems",
    "justifyContent",
  ],
  GridItem: ["column", "row", "columnSpan", "rowSpan", "justifySelf", "alignSelf"],
  Stack: [
    "direction",
    "wrap",
    "gap",
    "rowGap",
    "columnGap",
    "paddingInline",
    "paddingBlock",
    "alignItems",
    "justifyContent",
  ],
  StackItem: ["grow", "shrink", "basis", "alignSelf"],
};

/** The words `motion` takes: Core's, nothing else. */
export const MOTION_WORDS = {
  preset: ["fade", "slide", "scale", "collapse"],
  direction: ["inline-start", "inline-end", "block-start", "block-end"],
  speed: ["instant", "fast", "base", "slow", "entrance"],
  easing: ["standard", "emphasized", "decelerated", "accelerated"],
} as const;
/** The most milliseconds between one item of a list and the next. */
export const MOTION_MAX_STAGGER = 80;

/** The props of `component` that `at` may set in this catalog. */
export function atPropsOf(entry: CatalogComponent): readonly string[] {
  const table = Object.hasOwn(AT_PROPS, entry.name) ? (AT_PROPS[entry.name] ?? []) : [];
  return table.filter((name) => hasOwn(entry.props, name));
}

/** Whether a component's children glide when their order changes (`motion.shift`). */
export const takesShift = (entry: CatalogComponent): boolean =>
  entry.flow !== undefined || entry.name === "List" || entry.name === "Block";

/**
 * Attributes of the page a view may put on what a component draws, beside its props: its name and
 * state for a screen reader, what a test or a style of the page finds it by, how a field is typed in.
 * `ref` is a name: the application's own ref of that name gets the element (to focus it, measure it).
 */
const ATTRIBUTE =
  /^(?:data-[a-z][a-z0-9-]*|aria-[a-z]+|role|title|id|lang|dir|ref|tabIndex|autoFocus|autoComplete|enterKeyHint|inputMode)$/;
const ATTRIBUTE_PROP: PropDef = {
  type: { type: "union", of: [{ type: "string" }, { type: "boolean" }, { type: "number" }] },
  source: "runtime",
};
/** The definition of `name` on `entry`: its prop, or in a view an attribute of the page. */
export function propOf(
  entry: CatalogComponent | undefined,
  name: string,
  catalog: Catalog,
): PropDef | undefined {
  if (entry === undefined) return undefined;
  if (hasOwn(entry.props, name)) return entry.props[name];
  return catalog.trusted && ATTRIBUTE.test(name) ? ATTRIBUTE_PROP : undefined;
}

type Check = (
  value: unknown,
  type: PropType,
  path: string,
) => { readonly value: JsonValue } | { readonly error: GenError } | { readonly hold: true };

interface Found {
  readonly at?: GenAt;
  readonly show?: GenShow;
  readonly motion?: GenMotion;
}

const isSize = (value: unknown): value is RoomSize =>
  (ROOM_SIZE_NAMES as readonly unknown[]).includes(value);
const sizes = `The sizes are ${ROOM_SIZE_NAMES.join(", ")}.`;

/** `at`, `show` and `motion` of a raw node: what of them to keep, and what is wrong. */
export function checkFields(
  raw: Readonly<Record<string, unknown>>,
  entry: CatalogComponent,
  catalog: Catalog,
  at: string,
  id: string,
  check: Check,
  /** In a view, a value read from data: checks it and says whether it was one. */
  computed: (value: unknown, path: string) => boolean,
): { readonly found: Found; readonly errors: readonly GenError[] } {
  const errors: GenError[] = [];
  const fail = (path: string, message: string, hint: string, code: GenError["code"]) =>
    errors.push(genError(code, `${at}.${path}`, message, hint, id));
  const found: { at?: GenAt; show?: GenShow; motion?: GenMotion } = {};

  if (raw.at !== undefined && catalog.layout) {
    const names = atPropsOf(entry);
    if (names.length === 0) {
      fail(
        "at",
        `${entry.name} takes no at.`,
        "Only Stack, Grid, StackItem and GridItem do.",
        "invalid-layout",
      );
    } else if (!isPlainObject(raw.at)) {
      fail("at", "at is an object.", 'Write { "md": { … } }.', "invalid-layout");
    } else {
      const kept: Partial<Record<RoomSize, Record<string, JsonValue>>> = {};
      for (const size of Object.keys(raw.at)) {
        const props = raw.at[size];
        if (!isSize(size) || !isPlainObject(props)) {
          fail(`at.${size.slice(0, 40)}`, "Not a size and its props.", sizes, "invalid-layout");
          continue;
        }
        const own: Record<string, JsonValue> = {};
        for (const [name, value] of Object.entries(props)) {
          const def = names.includes(name) ? entry.props[name] : undefined;
          if (def === undefined) {
            fail(
              `at.${size}.${name.slice(0, 40)}`,
              `at sets no "${name.slice(0, 40)}" of ${entry.name}.`,
              `It may set: ${names.join(", ")}.`,
              "invalid-layout",
            );
            continue;
          }
          const path = `${at}.at.${size}.${name}`;
          if (computed(value, path)) {
            defineOwn(own, name, value);
            continue;
          }
          // An item's basis is any size here, where the prop itself is a step or a word.
          const type: PropType =
            catalog.trusted && name === "basis"
              ? { type: "union", of: [def.type, { type: "string" }] }
              : def.type;
          const checked = check(value, type, path);
          if ("error" in checked) errors.push(checked.error);
          else if ("value" in checked) defineOwn(own, name, checked.value);
        }
        if (Object.keys(own).length > 0) kept[size] = own;
      }
      if (Object.keys(kept).length > 0) {
        // Small to large, however they were written.
        found.at = Object.fromEntries(
          ROOM_SIZE_NAMES.flatMap((size) => (kept[size] === undefined ? [] : [[size, kept[size]]])),
        ) as GenAt;
      }
    }
  }

  if (raw.show !== undefined && catalog.layout) {
    const { show } = raw;
    if (
      !isPlainObject(show) ||
      Object.entries(show).some(
        ([key, size]) => (key !== "from" && key !== "until") || !isSize(size),
      )
    ) {
      fail("show", "show is { from?, until? }, each a size.", sizes, "invalid-layout");
    } else {
      const from = show.from as RoomSize | undefined;
      const until = show.until as RoomSize | undefined;
      if (
        from !== undefined &&
        until !== undefined &&
        ROOM_SIZE_NAMES.indexOf(from) >= ROOM_SIZE_NAMES.indexOf(until)
      ) {
        fail("show", "from is not below until: it never shows.", sizes, "invalid-layout");
      } else if (from !== undefined || until !== undefined) {
        found.show = {
          ...(from === undefined ? {} : { from }),
          ...(until === undefined ? {} : { until }),
        };
      }
    }
  }

  if (raw.motion !== undefined && catalog.motion) {
    const { motion } = raw;
    if (!isPlainObject(motion)) {
      fail("motion", "motion is an object.", 'Write { "preset": "fade" }.', "invalid-motion");
    } else {
      const kept: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(motion)) {
        const words = Object.hasOwn(MOTION_WORDS, key)
          ? (MOTION_WORDS[key as keyof typeof MOTION_WORDS] as readonly unknown[])
          : undefined;
        const path = `motion.${key.slice(0, 40)}`;
        if (words !== undefined) {
          if (words.includes(value)) kept[key] = value;
          else fail(path, `Not a ${key}.`, `Use one of: ${words.join(", ")}.`, "invalid-motion");
        } else if (key === "appear" || key === "shift") {
          if (typeof value !== "boolean") {
            fail(
              path,
              `${key} is true or false.`,
              "Write true, or leave it out.",
              "invalid-motion",
            );
          } else if (key === "shift" && value && !takesShift(entry)) {
            fail(
              path,
              `${entry.name} does not order children.`,
              "Only a Stack, a Grid or a List takes shift.",
              "invalid-motion",
            );
          } else kept[key] = value;
        } else if (key === "stagger") {
          const valid =
            Number.isInteger(value) &&
            (value as number) >= 0 &&
            (value as number) <= MOTION_MAX_STAGGER;
          if (!valid || raw.each === undefined) {
            fail(
              path,
              valid ? "stagger is between the items of each." : "Not a stagger.",
              `Milliseconds, 0–${MOTION_MAX_STAGGER}, on a node with each.`,
              "invalid-motion",
            );
          } else kept[key] = value;
        } else {
          fail(
            path,
            `"${key.slice(0, 40)}" is not part of motion.`,
            "It has preset, direction, speed, easing, appear, stagger and shift.",
            "invalid-motion",
          );
        }
      }
      if (Object.keys(kept).length > 0) found.motion = kept as GenMotion;
    }
  }
  return { found, errors };
}
