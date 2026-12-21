/*
 * Keys for a rendered list of objects that come and go (files, rejections): each entry keeps its
 * key, by the object itself, as others are added or removed around it, so a runtime keeps its
 * element (and the focus in it). Keys are never written to the page, so a key that differs between
 * the server and the browser changes nothing.
 */

/** An entry of a list, with its key and its place. */
export interface KeyedEntry<Item> {
  /** Stays with `item` while it is in the list; the same object twice is told apart by its turn. */
  readonly key: string;
  readonly item: Item;
  readonly index: number;
}

const keys = new WeakMap<object, number>();
let count = 0;

function keyOf(item: object): number {
  let key = keys.get(item);
  if (key === undefined) {
    count += 1;
    key = count;
    keys.set(item, key);
  }
  return key;
}

/** `list`'s entries, each with a key that stays with its object (see the file's comment). */
export function keyedEntries<Item extends object>(list: readonly Item[]): KeyedEntry<Item>[] {
  const turns = new Map<number, number>();
  return list.map((item, index) => {
    const own = keyOf(item);
    const turn = turns.get(own) ?? 0;
    turns.set(own, turn + 1);
    return { key: `${own}#${turn}`, item, index };
  });
}
