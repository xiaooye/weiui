/*
 * The state of a rendered document: its `data`, with what the user changed on top. A bound
 * control reads its value from here and writes back here; the host reads the whole of it to send
 * back to the model as context. When the document's own data changes (a `data` patch), the
 * user's changes stay on top of it.
 *
 * A change made inside a keyed repeat follows its item: when the list is reordered the change
 * moves with the item it was made on, and when the item is gone the change goes with it.
 */

import type { JsonObject, JsonValue } from "./format";
import { getAt, parsePointer, setAt } from "./json";
import { type Anchor, itemKeys, toPointer } from "./refs";

export interface DataStore {
  /** The data now: the document's, with the user's changes. Same object until something changes. */
  get(): JsonObject;
  read(pointer: string): JsonValue | undefined;
  /**
   * The user changed a bound value. A pointer through `__proto__` or malformed does nothing.
   * `anchors` tie the change to the keyed items it was made on (see `anchorsOf`).
   */
  write(pointer: string, value: JsonValue, anchors?: readonly Anchor[]): void;
  /** The document's data changed. */
  setBase(base: JsonObject): void;
  subscribe(listener: () => void): () => void;
}

export function createDataStore(
  base: JsonObject,
  onChange?: (data: JsonObject) => void,
): DataStore {
  type Change = { segments: string[]; value: JsonValue; anchors: readonly Anchor[] };
  let overlay = new Map<string, Change>();
  let current = base;
  let merged = base;
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of [...listeners]) listener();
  };
  return {
    get: () => merged,
    read(pointer) {
      const segments = parsePointer(pointer);
      return segments === undefined ? undefined : getAt(merged, segments);
    },
    write(pointer, value, anchors = []) {
      const segments = parsePointer(pointer);
      if (segments === undefined) return;
      const key = toPointer(segments);
      overlay.delete(key);
      overlay.set(key, { segments, value, anchors });
      merged = setAt(merged, segments, value);
      notify();
      onChange?.(merged);
    },
    setBase(next) {
      if (next === current) return;
      current = next;
      let data = next;
      const moved = new Map<string, Change>();
      for (const change of overlay.values()) {
        const segments = follow(next, change);
        if (segments === undefined) continue;
        const key = toPointer(segments);
        moved.delete(key);
        moved.set(key, { ...change, segments });
        data = setAt(data, segments, change.value);
      }
      overlay = moved;
      merged = data;
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Where a change is now: its path, with each anchored item's index replaced by where the item
 * with the same key now is; `undefined` when one of those items is gone.
 */
function follow(
  data: JsonObject,
  change: { readonly segments: readonly string[]; readonly anchors: readonly Anchor[] },
): string[] | undefined {
  const segments = [...change.segments];
  for (const anchor of change.anchors) {
    const list = getAt(data, segments.slice(0, anchor.at));
    if (!Array.isArray(list)) return undefined;
    const index = itemKeys(list, anchor.keyPointer).indexOf(anchor.key);
    if (index < 0) return undefined;
    segments[anchor.at] = String(index);
  }
  return segments;
}
