/*
 * A part's registry (a blueprint's `registry`): how a part learns what its content holds without
 * reading the content — each part inside it registers, once on the page, under its kind (a
 * breadcrumb's items and separators). Kinds are in page order; empty on the server and until the
 * parts are on the page, so the server's render and the one that hydrates agree.
 */
import {
  createContext,
  type RefObject,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/** What a part keeps of the parts registered with it, in page order. */
export interface Registry {
  /** The kinds of the registered parts, in page order. */
  kinds(): readonly string[];
  /** Registers a part whose element is `node`; returns how it leaves. */
  enter(kind: string, node: Node | null): () => void;
  /** Where the part whose element is `node` is among them: -1 while it is not registered. */
  indexOf(node: Node | null): number;
  subscribe(listener: () => void): () => void;
}

interface Entry {
  readonly kind: string;
  readonly node: Node | null;
}

const NONE: readonly string[] = [];

/** A registry: its order is the page's as each part enters, kept as parts leave the page. */
export function createRegistry(): Registry {
  let entries: Entry[] = [];
  let kinds: readonly string[] = NONE;
  const listeners = new Set<() => void>();
  const changed = () => {
    kinds = entries.map((entry) => entry.kind);
    for (const listener of listeners) listener();
  };
  return {
    kinds: () => kinds,
    enter(kind, node) {
      const entry: Entry = { kind, node };
      // Before the first registered part that comes after it on the page.
      const at = entries.findIndex(
        (other) =>
          node !== null &&
          other.node?.isConnected === true &&
          (node.compareDocumentPosition(other.node) & 4) !== 0,
      );
      entries =
        at < 0 ? [...entries, entry] : [...entries.slice(0, at), entry, ...entries.slice(at)];
      changed();
      return () => {
        entries = entries.filter((each) => each !== entry);
        changed();
      };
    },
    indexOf: (node) => entries.findIndex((entry) => entry.node === node),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** The registry of the part being rendered, made once. */
export function useRegistry(): Registry {
  const [registry] = useState(createRegistry);
  return registry;
}

/** The registry's kinds, kept current: none on the server and in the render that hydrates. */
export function useRegistryKinds(registry: Registry | null | undefined): readonly string[] {
  return useSyncExternalStore(
    (listener) => registry?.subscribe(listener) ?? (() => {}),
    () => registry?.kinds() ?? NONE,
    () => NONE,
  );
}

/**
 * Registers the part whose element `element` holds with `registry` (when it is inside one), once
 * it is on the page, under `kind`; it leaves as it goes. Gives the registry's kinds, and where the
 * part is among them (-1 until it is on the page).
 */
export function useRegistration(
  registry: Registry | null | undefined,
  kind: string,
  element: RefObject<Element | null>,
): { readonly kinds: readonly string[]; readonly index: number } {
  // The element it entered with: a part the registry hides keeps its place.
  const entered = useRef<Node | null>(null);
  useEffect(() => {
    if (registry === null || registry === undefined) return;
    entered.current = element.current;
    return registry.enter(kind, element.current);
  }, [registry, kind, element]);
  const kinds = useRegistryKinds(registry);
  return { kinds, index: kinds === NONE ? -1 : (registry?.indexOf(entered.current) ?? -1) };
}

/** The context a registry is handed down in. */
export const createRegistryContext = (name: string) => {
  const context = createContext<Registry | null>(null);
  context.displayName = name;
  return context;
};
