/*
 * What a part learns of the consumer's content, which Svelte renders but never shows its parent:
 * a snippet cannot be looked into. So the parts the content holds tell their part themselves, as
 * they are created and as their elements come and go.
 *
 * - `Collection`: a listbox's options or a menu's items, handed to Core in the order of the page
 *   (`collect`). Before the page exists — on the server, or before the first mount — they are
 *   handed over in the order they were created, which is the order they are written in.
 * - `Presence`: whether a public part is among the content (`has`).
 * - `Registry`: the kinds of the parts registered with a part, in page order (`registry`).
 */
import { untrack } from "svelte";

/** What an item says of itself: its value (a declared option), whether it is out of reach, the
 * props it declares (`by: "props"`). */
export type ItemFacts = Readonly<Record<string, unknown>> & {
  readonly value?: string;
  readonly disabled?: boolean | undefined;
};

/** One item, as its part holds it. */
export interface CollectedItem {
  /** Its place among the items, in the order of the page. */
  readonly index: number;
  /** Records the item's element, for as long as it is on the page: an attachment. */
  readonly attach: (element: Element) => () => void;
}

/**
 * One item. Its place on the page is its element, and an empty text node put just before it,
 * which stays when the element goes: an item its own `when` hides (an option the filter leaves
 * out) is still one of the items, where it was, until the part itself goes. The text node is put
 * there once the render that made the element is done: during it, Svelte still finds the nodes
 * after the element by walking to them.
 */
class Entry<Fields extends object = ItemFacts> implements CollectedItem {
  element: Element | null = $state(null);
  anchor: Text | null = $state(null);
  /** The text its element read last: its label while its element is away. */
  label = "";
  readonly #collection: Collection<Fields>;
  readonly read: () => Fields;
  /** The kind it is numbered among (`numbers` without `collect`): only its own. */
  readonly kind: string | undefined;
  constructor(collection: Collection<Fields>, read: () => Fields, kind?: string) {
    this.#collection = collection;
    this.read = read;
    this.kind = kind;
  }
  get index(): number {
    return this.#collection.indexOf(this);
  }
  node(): Node | null {
    return this.element ?? this.anchor;
  }
  readonly attach = (element: Element) => {
    this.element = element;
    this.#collection.changed();
    queueMicrotask(() => {
      if (untrack(() => this.element) !== element || !element.isConnected) return;
      const anchor = untrack(() => this.anchor) ?? document.createTextNode("");
      if (anchor.nextSibling !== element) element.before(anchor);
      this.anchor = anchor;
    });
    return () => {
      this.label = element.textContent?.trim() ?? "";
      this.element = null;
      this.#collection.changed();
    };
  };
}

/** Page order; an element not on the page keeps its place. */
const byPosition = (a: { node(): Node | null }, b: { node(): Node | null }) => {
  const [first, second] = [a.node(), b.node()];
  if (first === null || second === null) return 0;
  return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
};

const entryOrder = <Fields extends object>(a: Entry<Fields>, b: Entry<Fields>) => byPosition(a, b);

/**
 * The items of one part, handed to Core (`into`): `"declared"` ones by their value, disabled
 * flag and the text they read; `"index"` ones by their place (`value` is the index), whose labels
 * Core reads from the page; `"props"` ones by the props they declare (`fields`).
 */
export class Collection<Fields extends object = ItemFacts> {
  #entries: Entry<Fields>[] = $state.raw([]);
  #order: readonly Entry<Fields>[] | undefined = $state.raw();
  #version = $state(0);
  readonly #by: "declared" | "index" | "props";
  readonly #into: (items: readonly never[]) => void;

  /** Call during the part's initialization: the hand-over is one of its effects. */
  constructor(by: "declared" | "index" | "props", into: (items: readonly never[]) => void) {
    this.#by = by;
    this.#into = into;
    $effect(() => {
      void this.#version;
      const order = this.#entries.filter((entry) => entry.node() !== null).sort(entryOrder);
      const items = order.map((entry, index) => this.#item(entry, index));
      this.#order = order;
      untrack(() => into(items as never[]));
    });
  }

  #item(entry: Entry<Fields>, index: number): unknown {
    const facts = entry.read() as ItemFacts;
    if (this.#by === "props") return facts;
    const disabled = facts.disabled === true;
    if (this.#by === "index") return { value: String(index), label: "", disabled };
    const value = facts.value ?? "";
    const label = (entry.element?.textContent?.trim() ?? entry.label) || value;
    return disabled ? { value, label, disabled } : { value, label };
  }

  /** What the items declare, in the order of the page: read where Core asks, it follows them. */
  get fields(): Fields[] {
    return (this.#order ?? this.#entries).map((entry) => entry.read());
  }

  /**
   * An item being created, called as it is: it stays one of the items until it goes. Until the
   * page is there, the list is the items created so far.
   */
  register(read: () => Fields, kind?: string): CollectedItem {
    const entry = new Entry(this, read, kind);
    $effect(() => () => {
      untrack(() => entry.anchor)?.remove();
      this.forget(entry);
    });
    this.#entries = [...untrack(() => this.#entries), entry];
    if (untrack(() => this.#order) === undefined)
      untrack(() =>
        this.#into(this.#entries.map((each, index) => this.#item(each, index)) as never[]),
      );
    return entry;
  }

  /** Its place among the items, or among those of its kind when it registered with one. */
  indexOf(entry: Entry<Fields>): number {
    const mine = (list: readonly Entry<Fields>[]) =>
      entry.kind === undefined ? list : list.filter((each) => each.kind === entry.kind);
    const order = this.#order;
    const found = order === undefined ? -1 : mine(order).indexOf(entry);
    return found >= 0 ? found : mine(this.#entries).indexOf(entry);
  }

  /** Called as an item's element comes or goes: the list is handed over again. */
  changed(): void {
    // Untracked: an attachment calls it, and must not come to depend on the version it bumps.
    untrack(() => {
      this.#version += 1;
    });
  }

  forget(entry: Entry<Fields>): void {
    untrack(() => {
      this.#entries = this.#entries.filter((each) => each !== entry);
    });
    this.changed();
  }
}

interface Registered {
  readonly kind: string;
  node(): Node | null;
}

/** A registry, for a part that keeps one: the kinds of the parts registered with it, in page order. */
export class Registry {
  #entries: readonly Registered[] = $state.raw([]);

  /** The kinds of the registered parts, in page order: read in a render, it follows them. */
  kinds(): string[] {
    return [...this.#entries].sort(byPosition).map((entry) => entry.kind);
  }

  indexOf(entry: Registered): number {
    return [...this.#entries].sort(byPosition).indexOf(entry);
  }

  enter(entry: Registered): () => void {
    untrack(() => {
      this.#entries = [...this.#entries, entry];
    });
    return () =>
      untrack(() => {
        this.#entries = this.#entries.filter((each) => each !== entry);
      });
  }
}

/** A part's registration with its registry: made as its element is first on the page. */
export interface Registration {
  /** The registry's kinds, in page order; none outside one, on the server and until mounted. */
  kinds(): string[];
  /** Where the part is among them: -1 until it is on the page. */
  index(): number;
  /** Registers the part where its element is, the first time it is on the page: an attachment. */
  readonly attach: (element: Element) => void;
}

/**
 * Registers the part being created with `registry`, when it is inside one, under `kind`, for as
 * long as the part lives. A part may stop rendering its element because of where it is (an item
 * past a breadcrumb's last shown): its place is kept by an empty text node put where its element
 * first was, which stays when the element goes, and goes with the part.
 */
export function register(registry: Registry | undefined, kind: string): Registration {
  let anchor: Text | null = $state(null);
  const entry: Registered = { kind, node: () => anchor };
  let leave: (() => void) | undefined;
  $effect(() => () => {
    leave?.();
    anchor?.remove();
  });
  return {
    kinds: () => (registry === undefined || anchor === null ? [] : registry.kinds()),
    index: () => (registry === undefined || anchor === null ? -1 : registry.indexOf(entry)),
    attach(element) {
      if (registry === undefined || untrack(() => anchor)?.isConnected) return;
      const node = document.createTextNode("");
      element.before(node);
      untrack(() => {
        anchor?.remove();
        anchor = node;
      });
      leave ??= registry.enter(entry);
    },
  };
}

/** Whether a public part is among a part's content: each one there counts itself while mounted. */
export class Presence {
  #count = $state(0);
  get current(): boolean {
    return this.#count > 0;
  }
  /** Counts one more; what it returns counts it out. Call from an effect. */
  add(): () => void {
    untrack(() => (this.#count += 1));
    return () => untrack(() => (this.#count -= 1));
  }
}
