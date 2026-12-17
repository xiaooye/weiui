export interface CollectionItem {
  value: string;
  label: string;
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
