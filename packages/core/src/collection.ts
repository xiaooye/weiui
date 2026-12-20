export interface CollectionItem {
  /** @remarks Unique value identifying this choice. */
  value: string;
  /** @remarks Human-readable label used to display and search this choice. */
  label: string;
  /** @remarks Excludes the choice from keyboard navigation and selection. */
  disabled?: boolean;
}

export interface CollectionStore {
  readonly items: readonly CollectionItem[];
  setItems(items: readonly CollectionItem[]): void;
  /**
   * The next item that is not disabled, from `fromIndex` in `direction`, wrapping around; -1 when
   * there is none. With nothing to start from (-1, or an index outside the list), down lands on
   * the first enabled item and up on the last.
   */
  nextEnabled(fromIndex: number, direction: 1 | -1): number;
  findByPrefix(query: string, fromIndex?: number): number;
}

export function createCollection(initial: readonly CollectionItem[] = []): CollectionStore {
  let items = [...initial];
  return {
    get items() {
      return items;
    },
    setItems(next) {
      items = [...next];
    },
    nextEnabled(fromIndex, direction) {
      const count = items.length;
      if (count === 0) return -1;
      // Nothing to start from: start just outside the end the direction comes from.
      const start = fromIndex >= 0 && fromIndex < count ? fromIndex : direction === 1 ? -1 : count;
      for (let offset = 1; offset <= count; offset += 1) {
        const index = (((start + direction * offset) % count) + count) % count;
        if (!items[index]?.disabled) return index;
      }
      return -1;
    },
    findByPrefix(query, fromIndex = -1) {
      const normalized = query.trim().toLocaleLowerCase();
      if (!normalized || items.length === 0) return -1;
      for (let offset = 1; offset <= items.length; offset += 1) {
        const index = (fromIndex + offset + items.length) % items.length;
        const item = items[index];
        if (item && !item.disabled && item.label.toLocaleLowerCase().startsWith(normalized))
          return index;
      }
      return -1;
    },
  };
}

/**
 * Which of a trail's children to show, in order, when it shows at most `maxItems` of its items (a
 * breadcrumb): given each child's kind, `"item"` or `"separator"`, the indices to render and
 * `"ellipsis"` where the items left out go — the first item and the separator after it, the
 * ellipsis, then the last `maxItems - 1` items with the separator before them. `undefined` when
 * every item fits, or `maxItems` asks for none.
 */
export function collapseTrail(
  kinds: readonly string[],
  maxItems: number | undefined,
): (number | "ellipsis")[] | undefined {
  const items = kinds.flatMap((kind, index) => (kind === "separator" ? [] : [index]));
  if (maxItems === undefined || maxItems <= 0 || items.length <= maxItems) return undefined;
  const first = items[0];
  const firstKept = items[items.length - (maxItems - 1)];
  if (first === undefined || firstKept === undefined) return undefined;
  const shown: (number | "ellipsis")[] = [first];
  const firstSeparator = kinds[first + 1] === "separator" ? first + 1 : undefined;
  if (firstSeparator !== undefined) shown.push(firstSeparator);
  shown.push("ellipsis");
  const before = firstKept - 1;
  if (kinds[before] === "separator" && before !== firstSeparator) shown.push(before);
  for (let index = firstKept; index < kinds.length; index += 1) shown.push(index);
  return shown;
}

/**
 * Whether the child at `at` of a trail shows (see `collapseTrail`): every child does while the
 * trail is not known yet (`at` -1, on the server) or all its items fit.
 */
export function trailShows(
  kinds: readonly string[],
  at: number,
  maxItems: number | undefined,
): boolean {
  if (at < 0) return true;
  return collapseTrail(kinds, maxItems)?.includes(at) ?? true;
}

/** Whether the item that stands for those left out of a trail comes right after the child at `at`. */
export function trailEllipsisAfter(
  kinds: readonly string[],
  at: number,
  maxItems: number | undefined,
): boolean {
  if (at < 0) return false;
  const shown = collapseTrail(kinds, maxItems);
  if (shown === undefined) return false;
  const place = shown.indexOf(at);
  return place >= 0 && shown[place + 1] === "ellipsis";
}
