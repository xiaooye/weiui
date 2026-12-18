/*
 * Data references: where a binding, an expression or a repeat reads `data`. Three forms, all
 * strings, none of which can reach a prototype:
 *
 * - `/orders/0/total`: a JSON Pointer (RFC 6901) from the root of `data`.
 * - `0/total`, `1/name`, `0#`: from the item a repeat shows, in the form of a Relative JSON
 *   Pointer. The number counts repeats outward: `0` is the item of the nearest repeat around the
 *   node, `1` the item of the repeat around that one. `#` asks for the item's index.
 * - `$order/total`, `$order#`: the same, from the item of the enclosing repeat named `order`.
 *
 * A repeat gives every node in it a `Scope`: which list, and which item of it by key.
 */

import type { JsonValue } from "./format";
import { getAt, parsePointer } from "./json";

export type DataRef =
  | { readonly kind: "absolute"; readonly segments: readonly string[] }
  | {
      readonly kind: "relative";
      readonly up: number;
      readonly segments: readonly string[];
      readonly index: boolean;
    }
  | {
      readonly kind: "named";
      readonly name: string;
      readonly segments: readonly string[];
      readonly index: boolean;
    };

/** A repeat's `as`: a lower-case letter, then letters, digits or `_`; at most 32. */
export const REPEAT_NAME_PATTERN = "^[a-z][A-Za-z0-9_]{0,31}$";
const REPEAT_NAME = new RegExp(REPEAT_NAME_PATTERN);
/** Every form of data reference, as one pattern (for the JSON Schema). */
export const REF_PATTERN =
  "^(?:(?:/(?!(?:__proto__|constructor|prototype)(?:/|$))[^/]+)+|(?:0|[1-9][0-9]?|\\$[a-z][A-Za-z0-9_]{0,31})(?:#|(?:/(?!(?:__proto__|constructor|prototype)(?:/|$))[^/]+)*))$";

const RELATIVE = /^(0|[1-9][0-9]?)(#|\/.*)?$/s;
const NAMED = /^\$([a-z][A-Za-z0-9_]{0,31})(#|\/.*)?$/s;

export function isRepeatName(value: unknown): value is string {
  return typeof value === "string" && REPEAT_NAME.test(value);
}

/** A reference read, or `undefined` for one malformed, too long, or through an unsafe key. */
export function parseRef(text: unknown): DataRef | undefined {
  if (typeof text !== "string" || text.length > 512) return undefined;
  if (text.startsWith("/")) {
    const segments = parsePointer(text);
    return segments === undefined ? undefined : { kind: "absolute", segments };
  }
  const rest = (tail: string | undefined) => {
    if (tail === undefined || tail === "#") return [];
    return parsePointer(tail);
  };
  const relative = RELATIVE.exec(text);
  if (relative !== null) {
    const segments = rest(relative[2]);
    if (segments === undefined) return undefined;
    return { kind: "relative", up: Number(relative[1]), segments, index: relative[2] === "#" };
  }
  const named = NAMED.exec(text);
  if (named !== null) {
    const segments = rest(named[2]);
    if (segments === undefined) return undefined;
    return { kind: "named", name: named[1] as string, segments, index: named[2] === "#" };
  }
  return undefined;
}

/**
 * What a node inside a repeat knows of the item it shows: which list (read from the scope around
 * it) and which item of it, by key. Not by position: when the list changes, an item that is still
 * there is found again where it now is, so the scope of an untouched item stays the same object
 * and nothing in it needs drawing again.
 */
export interface Scope {
  readonly parent: Scope | undefined;
  /** The repeat's `as`, if it gave one. */
  readonly name: string | undefined;
  /** The repeat's list, read in `parent`. */
  readonly list: DataRef;
  /** The item's identity across changes of its list (its `key`, else its position). */
  readonly key: string;
  /** The repeat's `key` pointer into the item, when it gave one. */
  readonly keyPointer: readonly string[] | undefined;
}

/** Where a scope's item is now. */
export interface Located {
  readonly path: readonly string[];
  readonly index: number;
}

const keyCache = new WeakMap<readonly JsonValue[], Map<string, readonly string[]>>();

/** `itemKeys` of a list, computed once per list and key pointer. */
export function cachedKeys(
  items: readonly JsonValue[],
  keyPointer: readonly string[] | undefined,
): readonly string[] {
  let byPointer = keyCache.get(items);
  if (byPointer === undefined) {
    byPointer = new Map();
    keyCache.set(items, byPointer);
  }
  const at = keyPointer === undefined ? "" : `=${toPointer(keyPointer)}`;
  let keys = byPointer.get(at);
  if (keys === undefined) {
    keys = itemKeys(items, keyPointer);
    byPointer.set(at, keys);
  }
  return keys;
}

const located = new WeakMap<Scope, { data: JsonValue; at: Located | undefined }>();

/** Where `scope`'s item is in `data` now; `undefined` when its list or the item is gone. */
export function locate(scope: Scope, data: JsonValue): Located | undefined {
  const cached = located.get(scope);
  if (cached !== undefined && cached.data === data) return cached.at;
  const list = resolveRef(scope.list, scope.parent, data);
  let at: Located | undefined;
  if (Array.isArray(list.value) && list.path !== undefined) {
    const index = cachedKeys(list.value, scope.keyPointer).indexOf(scope.key);
    if (index >= 0) at = { path: [...list.path, String(index)], index };
  }
  located.set(scope, { data, at });
  return at;
}

/** A reference resolved: its value, and its path in `data` when it has one a control can write. */
export interface Resolved {
  readonly value: JsonValue | undefined;
  readonly path: readonly string[] | undefined;
}

const NOWHERE: Resolved = { value: undefined, path: undefined };

function fromScope(
  scope: Scope | undefined,
  segments: readonly string[],
  index: boolean,
  data: JsonValue,
): Resolved {
  if (scope === undefined) return NOWHERE;
  const at = locate(scope, data);
  if (at === undefined) return NOWHERE;
  if (index) return { value: at.index, path: undefined };
  const path = [...at.path, ...segments];
  return { value: getAt(data, path), path };
}

/** The scope a named reference means: the nearest enclosing repeat of that name. */
export function scopeNamed(scope: Scope | undefined, name: string): Scope | undefined {
  for (let current = scope; current !== undefined; current = current.parent) {
    if (current.name === name) return current;
  }
  return undefined;
}

/** `ref` read in `data` from `scope`. A reference that leads nowhere is `undefined`, never a throw. */
export function resolveRef(ref: DataRef, scope: Scope | undefined, data: JsonValue): Resolved {
  switch (ref.kind) {
    case "absolute":
      return { value: getAt(data, ref.segments), path: ref.segments };
    case "relative": {
      let target = scope;
      for (let up = 0; up < ref.up && target !== undefined; up++) target = target.parent;
      return fromScope(target, ref.segments, ref.index, data);
    }
    case "named":
      return fromScope(scopeNamed(scope, ref.name), ref.segments, ref.index, data);
  }
}

/** A JSON Pointer string for `segments`. */
export function toPointer(segments: readonly string[]): string {
  return segments.map((segment) => `/${segment.replace(/~/g, "~0").replace(/\//g, "~1")}`).join("");
}

/** The key of `item` by `keyPointer`, as a string; `undefined` when it has none usable. */
export function keyOf(item: JsonValue, keyPointer: readonly string[]): string | undefined {
  const value = getAt(item, keyPointer);
  if (typeof value === "string") return `s:${value}`;
  if (typeof value === "number" && Number.isFinite(value)) return `n:${value}`;
  if (typeof value === "boolean") return `b:${value}`;
  return undefined;
}

/**
 * The keys of a list's items, in order: by `keyPointer` when given, else by position. A key that
 * repeats, or an item without one, gets its position too, so every key is unique.
 */
export function itemKeys(items: readonly JsonValue[], keyPointer: readonly string[] | undefined) {
  const keys: string[] = [];
  const used = new Set<string>();
  items.forEach((item, index) => {
    const own = keyPointer === undefined ? undefined : keyOf(item, keyPointer);
    let key = own ?? `i:${index}`;
    if (used.has(key)) key = `${key}~${index}`;
    used.add(key);
    keys.push(key);
  });
  return keys;
}

/** One step of the path a write went through inside repeats: which item, found again by its key. */
export interface Anchor {
  /** The position in the written path of the item's index. */
  readonly at: number;
  readonly keyPointer: readonly string[];
  readonly key: string;
}

/**
 * The anchors of a write to `path` from `scope`: one for each enclosing repeat with a key whose
 * item the path goes through, so the write follows its item when the list is reordered.
 */
export function anchorsOf(
  scope: Scope | undefined,
  path: readonly string[],
  data: JsonValue,
): Anchor[] {
  const anchors: Anchor[] = [];
  for (let current = scope; current !== undefined; current = current.parent) {
    if (current.keyPointer === undefined || current.key.startsWith("i:")) continue;
    const item = locate(current, data);
    if (item === undefined) continue;
    const at = item.path.length - 1;
    if (path.length <= at) continue;
    if (!item.path.every((segment, index) => path[index] === segment)) continue;
    anchors.push({ at, keyPointer: current.keyPointer, key: current.key });
  }
  return anchors.sort((a, b) => a.at - b.at);
}
