/** One item of a list whose items play their way out: there, or leaving and kept until it has. */
export interface PresenceEntry<T> {
  readonly key: PropertyKey;
  /** The item, as it last was while it was there. */
  readonly item: T;
  readonly index: number;
  readonly present: boolean;
  /** It was not shown before: it plays its way in. */
  readonly fresh: boolean;
}

/**
 * What to show now that the list is `items`: those, in their order, and what `before` showed that is
 * no longer among them, each after the item it followed. The caller leaves out of `before` what has
 * finished leaving.
 */
export function presenceEntries<T>(
  before: readonly PresenceEntry<T>[],
  items: readonly T[],
  keyOf: (item: T, index: number) => PropertyKey,
): PresenceEntry<T>[] {
  const known = new Set(before.map(({ key }) => key));
  const next = items.map((item, index): PresenceEntry<T> => {
    const key = keyOf(item, index);
    return { key, item, index, present: true, fresh: !known.has(key) };
  });
  const present = new Set(next.map(({ key }) => key));
  const after = new Map<PropertyKey | undefined, PresenceEntry<T>[]>();
  let anchor: PropertyKey | undefined;
  for (const entry of before) {
    if (present.has(entry.key)) anchor = entry.key;
    else {
      const left = { ...entry, present: false, fresh: false };
      after.set(anchor, [...(after.get(anchor) ?? []), left]);
    }
  }
  return [
    ...(after.get(undefined) ?? []),
    ...next.flatMap((entry) => [entry, ...(after.get(entry.key) ?? [])]),
  ];
}
