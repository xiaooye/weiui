"use client";
/*
 * The React renderer. Each node subscribes to its own entry of the tree and to what it reads of
 * the data, so a stream chunk or a data change re-renders only the nodes it changed: the stream
 * keeps the others' identity, and a node whose resolved props come out equal keeps its last
 * render. A repeat draws one keyed instance per item; an item's scope finds it by key, so an item
 * a change did not touch is not drawn again when others are added, removed or moved.
 *
 * Each node renders inside its own error boundary: a component that throws becomes a small inline
 * note, never a broken tree. A child the stream has named but not written yet holds its place as a
 * skeleton, as does a node whose `loading` is true; a node whose `error` is set shows it instead,
 * and it is spoken at once. Speech goes through the AI announcer: "Interface updating" when a
 * stream starts, "Interface ready" when it ends, and the text of a `live` node when it changes.
 * When an update removes the element that had focus, focus moves to the nearest surviving node
 * around it, never to the page. Destructive actions wait for the user in a Confirmation.
 */

import { OVERLAY_FALLBACK_ATTRIBUTE } from "@weiui/core";
import { AiProvider, Confirmation, useAnnouncer } from "@weiui/react/ai";
import {
  Component,
  type CSSProperties,
  createContext,
  createElement,
  forwardRef,
  memo,
  type ReactNode,
  type Ref,
  Suspense,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  type ActionContext,
  type ActionDispatcher,
  type ActionHandler,
  computeParams,
  createActionDispatcher,
} from "../actions";
import type { Catalog } from "../catalog/catalog";
import type { CatalogComponent } from "../catalog/types";
import { createDataStore, type DataStore } from "../data";
import { truthy } from "../expr";
import type {
  GenDocumentInput,
  GenError,
  GenEvent,
  GenNode,
  GenTree,
  JsonObject,
  JsonValue,
} from "../format";
import {
  type CollectedItem,
  collectForm,
  collectItems,
  type Expansion,
  expandNode,
  expandTree,
  findInstance,
  type Instance,
  instanceKey,
  itemScope,
  type RenderEnv,
  type ResolvedNode,
  readBinding,
  readList,
  resolveNode,
  walkInstances,
} from "../instances";
import { getAt, jsonEqual, parsePointer } from "../json";
import { layoutProps } from "../layout/props";
import { flowOf, type NodeFlow } from "../layout/rules";
import { layoutStyle } from "../layout/style";
import { anchorsOf, locate, parseRef, type Scope, toPointer } from "../refs";
import { type GenSource, staticSource } from "../stream";
import { instanceText } from "../text";
import { validateDocument } from "../validate";
import {
  type Adapter,
  type AnyComponent,
  adapters,
  BareContext,
  type ComponentMap,
  type FormCheck,
  type NodeAttrs,
  open,
  type ReactComponents,
  type Rows,
} from "./adapters";

export interface GenUIStrings {
  /** Announced when a stream starts drawing. */
  readonly updating: string;
  /** Announced when it is complete. */
  readonly ready: string;
  /** In place of a node whose component threw. */
  readonly failed: string;
  /** In place of a node whose component the host did not provide. */
  readonly unavailable: string;
  /** The accessible name of a node's placeholder while its `loading` is true. */
  readonly loading: string;
  /** In place of a node whose `error` is true rather than a text. */
  readonly error: string;
  /** Announced when a form will not submit: some of its fields need attention. */
  readonly invalid: string;
  /** A field's error, in a component that is itself the form (Form): it needs a value. */
  readonly fieldRequired: string;
  /** A field's error, in a component that is itself the form (Form): its value is not one it takes. */
  readonly fieldInvalid: string;
}

export const DEFAULT_GENUI_STRINGS: GenUIStrings = {
  updating: "Interface updating",
  ready: "Interface ready",
  failed: "This part could not be shown.",
  unavailable: "This part is not available.",
  loading: "Loading",
  error: "Something went wrong.",
  invalid: "Some fields need attention.",
  fieldRequired: "Fill in this field.",
  fieldInvalid: "Check this value.",
};

export interface GenUIProps {
  readonly catalog: Catalog;
  /** The components to render with, by `@weiui/react` export name (`standardComponents`). */
  readonly components: ReactComponents;
  /**
   * Adapters for the opt-in components the catalog allows, by catalog name (`extendedAdapters`
   * from `@weiui/genui/react/extended`). They add to the built-in ones, never replace one.
   */
  readonly adapters?: Readonly<Record<string, Adapter>>;
  /** A whole document: validated here in tolerant mode. */
  readonly document?: GenDocumentInput | GenTree;
  /** A stream (`createDocumentStream`, `createPatchStream`): rendered as it grows. */
  readonly stream?: GenSource;
  /** Handlers by action name. */
  readonly actions?: Readonly<Record<string, ActionHandler>>;
  /** Called for an action with no handler in `actions`. */
  readonly onAction?: (action: string, params: JsonObject, context: ActionContext) => unknown;
  /** The user changed bound data: send it to the model as context. */
  readonly onDataChange?: (data: JsonObject) => void;
  /** The document named an action badly: errors to send back to the model. */
  readonly onReject?: (errors: readonly GenError[]) => void;
  readonly strings?: Partial<GenUIStrings>;
  /**
   * The language numbers, dates and plurals are formatted in when the document names none.
   * @default "en"
   */
  readonly locale?: string;
  /** The time zone dates are formatted in. @default the user's */
  readonly timeZone?: string;
  /**
   * How the interface's own status ("updating", "ready") is spoken: `polite` waits for a pause,
   * `assertive` interrupts, `off` says nothing (the host speaks for it). Nodes' own `live` and
   * errors are unaffected. @default "polite"
   */
  readonly politeness?: "polite" | "assertive" | "off";
  /** The accessible name of the region the interface is drawn in. */
  readonly label?: string;
  readonly className?: string;
  /**
   * Everything the interface draws stays inside the region it is drawn in: overlays render where
   * they are written, out of the browser's top layer; a Portal's content goes to the end of the
   * region, not to the body; no overlay is modal to the page, which stays usable around it. For a
   * host that shows the interface as part of its own page (a preview, a design canvas). An element
   * placed `fixed` is placed against the region's nearest transformed ancestor: the host gives it
   * one where it wants it held. @default false
   */
  readonly contained?: boolean;
}

/**
 * What `<GenView>` gives the renderer: the application's own data, by reference, and its functions,
 * instead of a document's data and the actions it may ask for.
 */
export interface ViewHost {
  readonly data: unknown;
  readonly actions?:
    | Readonly<Record<string, ((params?: never) => unknown) | undefined>>
    | undefined;
  readonly set?: ((pointer: string, value: never) => void) | undefined;
  readonly blocks?: Readonly<Record<string, AnyComponent>> | undefined;
  /** The application's refs, by the names nodes give (`props.ref`). */
  readonly refs?: Readonly<Record<string, Ref<unknown> | undefined>> | undefined;
  /** `PresenceGroup` and `Shift`, StackItem, GridItem, Skeleton and Alert. */
  readonly parts: Readonly<
    Record<
      "PresenceGroup" | "Shift" | "StackItem" | "GridItem" | "Skeleton" | "Alert",
      AnyComponent
    >
  >;
}

/** A store over the application's data: it holds none, and a write asks the application. */
function createHostStore(view: () => ViewHost | undefined): DataStore {
  const listeners = new Set<() => void>();
  const get = () => (view()?.data ?? {}) as JsonObject;
  let told: unknown;
  return {
    get,
    read: (pointer) => {
      const segments = parsePointer(pointer);
      return segments === undefined ? undefined : getAt(get(), segments);
    },
    write: (pointer, value) => view()?.set?.(pointer, value as never),
    setBase(next) {
      if (next === told) return;
      told = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** A tiny store: a value, and who to tell when it changes. */
interface Store<T> {
  get(): T;
  subscribe(listener: () => void): () => void;
}

/**
 * The user's changes to state props bound to nothing, by instance. A change holds while the
 * node's own value is the one it was made over: when the document sets a new one, it wins.
 */
interface LocalStore extends Store<number> {
  read(key: string, own: JsonValue | undefined): JsonValue | undefined;
  write(key: string, value: JsonValue, own: JsonValue | undefined): void;
}

function createLocalStore(): LocalStore {
  const values = new Map<string, { value: JsonValue; own: JsonValue | undefined }>();
  const listeners = new Set<() => void>();
  let version = 0;
  return {
    get: () => version,
    read(key, own) {
      const entry = values.get(key);
      return entry !== undefined && jsonEqual(entry.own, own) ? entry.value : undefined;
    },
    write(key, value, own) {
      values.set(key, { value, own });
      version++;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Which form controls a submit found wanting, by instance key. */
interface FormMarks extends Store<ReadonlySet<string>> {
  set(keys: ReadonlySet<string>): void;
  clear(key: string): void;
}

function createMarks(): FormMarks {
  let marks: ReadonlySet<string> = new Set();
  const listeners = new Set<() => void>();
  const set = (next: ReadonlySet<string>) => {
    marks = next;
    for (const listener of [...listeners]) listener();
  };
  return {
    get: () => marks,
    set,
    clear(key) {
      if (!marks.has(key)) return;
      const next = new Set(marks);
      next.delete(key);
      set(next);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

interface RenderContext {
  readonly catalog: Catalog;
  readonly components: ReactComponents;
  readonly adapters: Readonly<Record<string, Adapter>>;
  readonly source: GenSource;
  readonly data: DataStore;
  readonly local: LocalStore;
  readonly marks: FormMarks;
  /** The whole interface as it shows now: every repeat's items, form values. */
  readonly plan: Store<Expansion>;
  /** Subscribes to everything a node's resolution reads. */
  readonly subscribe: (listener: () => void) => () => void;
  readonly env: (data: JsonObject) => RenderEnv;
  readonly locale: () => string;
  readonly timeZone: string | undefined;
  readonly dispatcher: ActionDispatcher;
  readonly strings: GenUIStrings;
  readonly reject: (errors: readonly GenError[]) => void;
  readonly speak: (text: string, priority: "polite" | "assertive") => void;
  /** Where content that leaves its place goes (see `AdapterProps.container`). */
  readonly container: HTMLElement | null | undefined;
  /** Whether the event being handled now happened on the host's page, outside a contained region. */
  readonly fromHost: () => boolean;
  /** Set for a view: the application's data and functions (see `ViewHost`). */
  readonly view: (() => ViewHost) | undefined;
  /** One node as it shows in `scope`, with what is in it. */
  readonly instance: (node: GenNode, scope: Scope | undefined) => Instance | undefined;
}

const Context = createContext<RenderContext | null>(null);
/** The item a node inside a repeat shows. */
const ScopeContext = createContext<Scope | undefined>(undefined);
/** How the closest node around lays out its children: what a node's layout resolves against. */
const FlowContext = createContext<NodeFlow>(flowOf(undefined, {}));
/** A form GenUI wraps a node with a layout in: no box of its own, so the node is the box. */
const NO_BOX = { display: "contents" } as const;

/** Layout declarations as React's style: `inline-size` → `inlineSize`. */
function reactStyle(declarations: Readonly<Record<string, string>>): CSSProperties | undefined {
  const entries = Object.entries(declarations);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(
    entries.map(([name, value]) => [
      name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
      value,
    ]),
  );
}

/** Whether a child of the node is positioned absolutely: the node is then what it is placed in. */
function useAbsoluteChild(node: GenNode, on: boolean): boolean {
  const { source } = useRender();
  const read = () => {
    if (!on || typeof node.children === "string") return false;
    const nodes = source.getSnapshot().nodes;
    return [...node.children, ...Object.values(node.slots).flat()].some(
      (id) => nodes.get(id)?.layout?.position === "absolute",
    );
  };
  return useSyncExternalStore(on ? source.subscribe : NO_SUBSCRIBE, read, read);
}
const NO_SUBSCRIBE = () => () => {};

/** The props an `asChild` part merges onto its one child, for the node with this id. */
const HandedContext = createContext<
  { readonly id: string; readonly props: Readonly<Record<string, unknown>> } | undefined
>(undefined);

/**
 * A part's one child node (`children: "node"`), as the element its component's `asChild` merges
 * props onto: it hands them, the ref with them, to that node, whose adapter puts them on its own
 * element. An overlay's trigger so gives its Button the state, handlers and anchor it needs.
 */
const Handed = forwardRef<unknown, { readonly node: string }>(function Handed(
  { node, ...props },
  ref,
) {
  return (
    <HandedContext.Provider value={{ id: node, props: { ...props, ref } }}>
      <NodeView id={node} />
    </HandedContext.Provider>
  );
});

function useRender(): RenderContext {
  const context = useContext(Context);
  if (context === null) throw new Error("@weiui/genui: a node rendered outside GenUI");
  return context;
}

function isTree(value: GenDocumentInput | GenTree): value is GenTree {
  return value.nodes instanceof Map;
}

const EMPTY_TREE: GenTree = {
  root: undefined,
  nodes: new Map(),
  data: {},
  status: "complete",
  errors: [],
};
const NO_MARKS: ReadonlySet<string> = new Set();

function Pending() {
  return <span data-genui-pending="" aria-hidden="true" className="wui-skeleton" />;
}

function Note({ id, text, kind }: { id: string; text: string; kind: "failed" | "unavailable" }) {
  return (
    <span role="note" data-genui-note={kind} data-genui-node={id}>
      {text}
    </span>
  );
}

interface BoundaryProps {
  readonly node: GenNode;
  readonly text: string;
  readonly children: ReactNode;
}

/** One node's error boundary: a throw becomes a note, and a new version of the node retries. */
interface BoundaryState {
  readonly error: boolean;
  /** The version of the node that threw. */
  readonly failed: GenNode | undefined;
}

class NodeBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { error: false, failed: undefined };

  static getDerivedStateFromError(): Partial<BoundaryState> {
    return { error: true };
  }

  static getDerivedStateFromProps(
    props: BoundaryProps,
    state: BoundaryState,
  ): Partial<BoundaryState> | null {
    if (state.error && state.failed === undefined) return { failed: props.node };
    if (state.failed !== undefined && state.failed !== props.node)
      return { error: false, failed: undefined };
    return null;
  }

  override render(): ReactNode {
    if (this.state.error)
      return <Note id={this.props.node.id} text={this.props.text} kind="failed" />;
    return this.props.children;
  }
}

function useStreaming(source: GenSource): boolean {
  return useSyncExternalStore(
    source.subscribe,
    () => source.getSnapshot().status === "streaming",
    () => source.getSnapshot().status === "streaming",
  );
}

const MOTION = ["preset", "direction", "speed", "easing", "appear", "stagger"] as const;

/** How a node of a view comes and goes, when its `motion` says; its children's shift aside. */
function comingOf(node: GenNode): Record<string, unknown> | undefined {
  const { motion } = node;
  if (motion === undefined) return undefined;
  const props = MOTION.flatMap((name) =>
    motion[name] === undefined ? [] : [[name, motion[name]]],
  );
  return props.length === 0 ? undefined : Object.fromEntries(props);
}

/** Whether a node shows: every item around it is still in its list, and its `when` holds. */
function isShown(node: GenNode, scope: Scope | undefined, context: RenderContext): boolean {
  const data = context.data.get();
  for (let current = scope; current !== undefined; current = current.parent)
    if (locate(current, data) === undefined) return false;
  return (
    node.when === undefined ||
    truthy(readBinding(node.when, scope, context.env(data), context.catalog).value)
  );
}

/** A view's node that plays on its way out: it stays as it last was until it has left. */
function Lasting({
  node,
  scope,
  ref,
}: {
  node: GenNode;
  scope: Scope | undefined;
  ref?: Ref<unknown>;
}) {
  const context = useRender();
  const last = useRef(context.data.get());
  const read = () => {
    const shown = isShown(node, scope, context);
    if (shown) last.current = context.data.get();
    return shown;
  };
  const shown = useSyncExternalStore(context.subscribe, read, read);
  const held = useMemo((): RenderContext => {
    if (shown) return context;
    const data = last.current;
    return {
      ...context,
      data: { ...context.data, get: () => data, subscribe: NO_SUBSCRIBE },
      subscribe: NO_SUBSCRIBE,
    };
  }, [shown, context]);
  return (
    <Context.Provider value={held}>
      <InstanceView node={node} scope={scope} outer={{ ref }} />
    </Context.Provider>
  );
}

/** A view's node with a `motion`, where it stands: there, or on its way in or out. */
function ComingView({ node, scope }: { node: GenNode; scope: Scope | undefined }) {
  const context = useRender();
  const read = () => isShown(node, scope, context);
  const shown = useSyncExternalStore(context.subscribe, read, read);
  const Group = open(context.view?.().parts.PresenceGroup);
  return (
    <Group {...comingOf(node)}>
      {shown ? <Lasting key={node.id} node={node} scope={scope} /> : null}
    </Group>
  );
}

const NodeView = memo(function NodeView({ id }: { id: string }) {
  const { source, strings, view } = useRender();
  const scope = useContext(ScopeContext);
  const node = useSyncExternalStore(
    source.subscribe,
    () => source.getSnapshot().nodes.get(id),
    () => source.getSnapshot().nodes.get(id),
  );
  const streaming = useStreaming(source);
  if (node === undefined) return streaming ? <Pending /> : null;
  return (
    <NodeBoundary node={node} text={strings.failed}>
      <Suspense fallback={<Pending />}>
        {node.each === undefined ? (
          view !== undefined &&
          comingOf(node) !== undefined &&
          (node.when !== undefined || node.motion?.appear === true) ? (
            <ComingView node={node} scope={scope} />
          ) : (
            <InstanceView node={node} scope={scope} />
          )
        ) : view !== undefined ? (
          <ListView node={node} scope={scope} />
        ) : (
          <RepeatView node={node} scope={scope} />
        )}
      </Suspense>
    </NodeBoundary>
  );
});

/** What a repeat shows now: its items' keys, as far as the plan lets it, and whether any show. */
interface RepeatPlan {
  readonly keys: readonly string[];
  readonly shown: number;
  /** The plan reached the repeat (it is not inside something hidden). */
  readonly found: boolean;
  /** Its list is not in data (yet). */
  readonly missing: boolean;
}

interface ListPlan {
  readonly keys: readonly string[];
  /** Those whose `when` holds: `keys` itself without one. */
  readonly shown: readonly string[];
}
const NO_LIST: ListPlan = { keys: [], shown: [] };

/** The items of a view's repeat, read where it stands: no plan of the whole is made. */
function useList(node: GenNode | undefined, scope: Scope | undefined): ListPlan {
  const context = useRender();
  const last = useRef(NO_LIST);
  const read = (): ListPlan => {
    if (node === undefined) return NO_LIST;
    const { keys, keyPointer } = readList(node, scope, context.env(context.data.get()));
    const shown =
      node.when === undefined
        ? keys
        : keys.filter((key) => isShown(node, itemScope(node, key, keyPointer, scope), context));
    const before = last.current;
    if (keys === before.keys && shown === before.shown) return before;
    const next = { keys, shown };
    if (jsonEqual(next, before)) return before;
    last.current = next;
    return next;
  };
  return useSyncExternalStore(context.subscribe, read, read);
}

/** A view's repeat: its items, coming and going as `motion` says, or what stands for none. */
function ListView({ node, scope }: { node: GenNode; scope: Scope | undefined }) {
  const { view } = useRender();
  const { keys, shown } = useList(node, scope);
  const coming = comingOf(node);
  const Group = open(view?.().parts.PresenceGroup);
  const items = (coming === undefined ? keys : shown).map((itemKey) => (
    <RepeatItem
      key={itemKey}
      node={node}
      listRef={node.each?.in ?? ""}
      name={node.each?.as}
      itemKey={itemKey}
      keyPointer={node.each?.key}
      parent={scope}
      lasts={coming !== undefined}
    />
  ));
  const empty = node.each?.empty;
  return (
    <>
      {coming === undefined ? items : <Group {...coming}>{items}</Group>}
      {shown.length === 0 && empty !== undefined ? <NodeView id={empty} /> : null}
    </>
  );
}

const NO_REPEAT: RepeatPlan = { keys: [], shown: 0, found: false, missing: true };

function RepeatView({ node, scope }: { node: GenNode; scope: Scope | undefined }) {
  const { plan, source, data, env } = useRender();
  const key = instanceKey(node.id, scope);
  const last = useRef<RepeatPlan>(NO_REPEAT);
  const read = (): RepeatPlan => {
    const expansion = plan.get();
    const cap = expansion.caps.get(key);
    const list = readList(node, scope, env(data.get()));
    const next: RepeatPlan =
      cap === undefined
        ? NO_REPEAT
        : {
            keys: list.keys.slice(0, cap),
            shown: expansion.shown.get(key) ?? 0,
            found: true,
            missing: list.items === undefined,
          };
    if (jsonEqual(next, last.current)) return last.current;
    last.current = next;
    return next;
  };
  const repeat = useSyncExternalStore(plan.subscribe, read, read);
  const streaming = useStreaming(source);
  if (!repeat.found) return null;
  if (repeat.missing && streaming) return <Pending />;
  const empty = node.each?.empty;
  return (
    <>
      {repeat.keys.map((itemKey) => (
        <RepeatItem
          key={itemKey}
          node={node}
          listRef={node.each?.in ?? ""}
          name={node.each?.as}
          itemKey={itemKey}
          keyPointer={node.each?.key}
          parent={scope}
        />
      ))}
      {/* Items hidden by their `when` still render (as nothing), so they can show again. */}
      {repeat.shown === 0 && empty !== undefined ? <NodeView id={empty} /> : null}
    </>
  );
}

const RepeatItem = memo(function RepeatItem({
  node,
  listRef,
  name,
  itemKey,
  keyPointer,
  parent,
  lasts = false,
  ref,
}: {
  node: GenNode;
  listRef: string;
  name: string | undefined;
  itemKey: string;
  keyPointer: string | undefined;
  parent: Scope | undefined;
  /** In a view: it plays on its way out, on the element that takes `ref`. */
  lasts?: boolean;
  ref?: Ref<unknown>;
}) {
  const { strings } = useRender();
  // The scope stays the same object while the item is in its list, wherever it moves.
  const scope = useMemo((): Scope | undefined => {
    const list = parseRef(listRef);
    if (list === undefined) return undefined;
    return {
      parent,
      name,
      list,
      key: itemKey,
      keyPointer:
        keyPointer === undefined ? undefined : keyPointer === "" ? [] : parsePointer(keyPointer),
    };
  }, [listRef, name, itemKey, keyPointer, parent]);
  if (scope === undefined) return null;
  return (
    <ScopeContext.Provider value={scope}>
      <NodeBoundary node={node} text={strings.failed}>
        {lasts ? (
          <Lasting node={node} scope={scope} ref={ref} />
        ) : (
          <InstanceView node={node} scope={scope} />
        )}
      </NodeBoundary>
    </ScopeContext.Provider>
  );
});

const NO_ITEMS: Readonly<Record<string, readonly CollectedItem[]>> = {};

/**
 * The items of a collection (`Adapter.collects`) as the plan shows them now: the same object
 * while they are unchanged, so the component renders again only when its items change.
 */
function useCollected(
  node: GenNode,
  scope: Scope | undefined,
  owner: string | undefined,
  parts: readonly string[] | undefined,
  groups: Readonly<Record<string, string>> = {},
): Readonly<Record<string, readonly CollectedItem[]>> {
  const { plan, instance: find } = useRender();
  const last = useRef(NO_ITEMS);
  const read = () => {
    if (parts === undefined || owner === undefined) return NO_ITEMS;
    const instance = find(node, scope);
    const next: Record<string, CollectedItem[]> = {};
    for (const part of parts) {
      const inner = Object.hasOwn(groups, part) ? groups[part] : undefined;
      next[part] =
        instance === undefined
          ? []
          : collectItems(instance, `${owner}.${part}`, `${owner}.${inner ?? part}`);
    }
    if (jsonEqual(next, last.current)) return last.current;
    last.current = next;
    return next;
  };
  return useSyncExternalStore(plan.subscribe, read, read);
}

/** `node` resolved in `scope`: the same object while nothing it shows has changed. */
function useResolved(
  node: GenNode,
  entry: CatalogComponent | undefined,
  scope: Scope | undefined,
): ResolvedNode {
  const { data, local, subscribe, env, catalog } = useRender();
  const cache = useRef<
    | {
        node: GenNode;
        scope: Scope | undefined;
        data: JsonObject;
        version: number;
        result: ResolvedNode;
      }
    | undefined
  >(undefined);
  const read = (): ResolvedNode => {
    const current = data.get();
    const version = local.get();
    const last = cache.current;
    if (
      last !== undefined &&
      last.node === node &&
      last.scope === scope &&
      last.data === current &&
      last.version === version
    ) {
      return last.result;
    }
    const resolved = resolveNode(node, entry, scope, env(current), catalog);
    const result = last !== undefined && jsonEqual(last.result, resolved) ? last.result : resolved;
    cache.current = { node, scope, data: current, version, result };
    return result;
  };
  return useSyncExternalStore(subscribe, read, read);
}

function Loading({
  id,
  instance,
  style,
}: {
  id: string;
  instance: string;
  style: CSSProperties | undefined;
}) {
  const { strings } = useRender();
  return (
    <span
      style={style}
      role="img"
      aria-label={strings.loading}
      aria-busy="true"
      className="wui-skeleton"
      data-genui-loading=""
      data-genui-node={id}
      data-genui-instance={instance}
    />
  );
}

function ErrorNote({
  id,
  instance,
  text,
  style,
}: {
  id: string;
  instance: string;
  text: string;
  style: CSSProperties | undefined;
}) {
  const { speak } = useRender();
  useEffect(() => speak(text, "assertive"), [speak, text]);
  return (
    <span
      role="note"
      data-genui-note="error"
      data-genui-node={id}
      data-genui-instance={instance}
      // In the node's place, with its box: a block, as the node's own element would be one.
      style={style === undefined ? undefined : { display: "block", ...style }}
    >
      {text}
    </span>
  );
}

/** Speaks the text of a `live` node when it changes (not when it first appears). */
function LiveText({ instance, priority }: { instance: string; priority: "polite" | "assertive" }) {
  const { plan, catalog, speak, strings, locale } = useRender();
  const read = () => {
    const found = findInstance(plan.get().root, instance);
    return found === undefined
      ? ""
      : instanceText(found, catalog, {
          loadingText: strings.loading,
          errorText: strings.error,
          locale: locale(),
        });
  };
  const text = useSyncExternalStore(plan.subscribe, read, read);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    speak(text, priority);
  }, [text, priority, speak]);
  return null;
}

/** An element that puts what a parent gives it (a ref, a class) on what it draws. */
function Held({
  draw,
  ...given
}: {
  draw: (given: Readonly<Record<string, unknown>>) => ReactNode;
}) {
  return draw(given);
}

const NOTHING_GIVEN: Readonly<Record<string, unknown>> = {};

function give(ref: unknown, element: unknown): (() => void) | undefined {
  if (typeof ref === "function") {
    const done = ref(element);
    return typeof done === "function" ? done : () => ref(null);
  }
  if (typeof ref !== "object" || ref === null) return undefined;
  (ref as { current: unknown }).current = element;
  return () => {
    (ref as { current: unknown }).current = null;
  };
}

/** What goes on a view's node from outside, with the application's ref of the name it gives. */
function useOuter(
  node: GenNode,
  outer: Readonly<Record<string, unknown>>,
  view: ViewHost | undefined,
): Readonly<Record<string, unknown>> {
  const name = view === undefined ? undefined : node.props.ref;
  const own = typeof name === "string" ? view?.refs?.[name] : undefined;
  const above = outer.ref;
  return useMemo(() => {
    if (own === undefined) return outer;
    const both = (element: unknown) => {
      const undo = [give(own, element), give(above, element)];
      return () => {
        for (const each of undo) each?.();
      };
    };
    return { ...outer, ref: both };
  }, [own, above, outer]);
}

/** The slots of a view's node that something fills now: one left empty is not given at all. */
function useFilled(node: GenNode, scope: Scope | undefined): string {
  const context = useRender();
  const read = () => {
    if (context.view === undefined) return "";
    const nodes = context.source.getSnapshot().nodes;
    return Object.entries(node.slots)
      .filter(([, ids]) =>
        ids.some((id) => {
          const child = nodes.get(id);
          if (child === undefined) return false;
          if (child.each === undefined) return isShown(child, scope, context);
          if (child.each.empty !== undefined) return true;
          const { keys, keyPointer } = readList(child, scope, context.env(context.data.get()));
          return child.when === undefined
            ? keys.length > 0
            : keys.some((key) => isShown(child, itemScope(child, key, keyPointer, scope), context));
        }),
      )
      .map(([slot]) => slot)
      .join(" ");
  };
  return useSyncExternalStore(context.subscribe, read, read);
}

function InstanceView({
  node,
  scope,
  outer: around = NOTHING_GIVEN,
}: {
  node: GenNode;
  scope: Scope | undefined;
  /** In a view: what goes on the node's outermost element. */
  outer?: Readonly<Record<string, unknown>>;
}) {
  const context = useRender();
  const view = context.view?.();
  const outer = useOuter(node, around, view);
  const { catalog, components, data: store, local, marks, dispatcher, strings, reject } = context;
  const entry = catalog.components.get(node.component);
  const resolved = useResolved(node, entry, scope);
  const key = instanceKey(node.id, scope);
  const adapter: Adapter | undefined = context.adapters[node.component];
  const collected = useCollected(node, scope, entry?.component, adapter?.collects, adapter?.groups);
  const filled = useFilled(node, scope);
  const rowNode =
    view !== undefined && node.component === "VirtualList" && typeof node.children !== "string"
      ? context.source.getSnapshot().nodes.get(node.children[0] ?? "")
      : undefined;
  const list = useList(rowNode, scope);
  const handed = useContext(HandedContext);
  const marked = useSyncExternalStore(
    marks.subscribe,
    () => marks.get().has(key),
    () => false,
  );
  const parentFlow = useContext(FlowContext);
  const absoluteChild = useAbsoluteChild(node, catalog.layout && view === undefined);
  if (!resolved.shown) return null;
  // The node's box in its parent, and how it lays out its own children.
  const ownFlow = flowOf(entry?.flow, resolved.props);
  const styled = catalog.layout && view === undefined;
  const style = styled
    ? reactStyle(
        layoutStyle(node.layout, parentFlow.flow, {
          wrap: parentFlow.wrap,
          absoluteChild,
        }),
      )
    : undefined;
  if (view !== undefined && resolved.loading)
    return <>{createElement(open(view.parts.Skeleton))}</>;
  if (view !== undefined && resolved.error !== undefined) {
    const Alert = open(view.parts.Alert);
    return (
      <Alert color="destructive">{resolved.error === true ? strings.error : resolved.error}</Alert>
    );
  }
  if (resolved.loading) return <Loading id={node.id} instance={key} style={style} />;
  if (resolved.error !== undefined) {
    return (
      <ErrorNote
        id={node.id}
        instance={key}
        text={resolved.error === true ? strings.error : resolved.error}
        style={style}
      />
    );
  }
  if (entry === undefined || adapter === undefined) {
    return <Note id={node.id} text={strings.unavailable} kind="unavailable" />;
  }
  const C: ComponentMap = {};
  for (const name of adapter.uses) {
    const found = Object.hasOwn(components, name) ? components[name] : undefined;
    if (found === undefined)
      return <Note id={node.id} text={strings.unavailable} kind="unavailable" />;
    C[name] = found;
  }

  const dispatch = (
    target: GenNode,
    where: Scope | undefined,
    event: GenEvent,
    values?: JsonObject,
  ) => {
    if (view !== undefined) {
      const handler = target.on[event];
      const call = handler === undefined ? undefined : view.actions?.[handler.action];
      if (handler === undefined || call === undefined) return;
      const params = {
        ...computeParams(
          handler.params ?? {},
          store.get(),
          {
            ...(where === undefined ? {} : { scope: where }),
            locale: context.locale(),
            ...(context.timeZone === undefined ? {} : { timeZone: context.timeZone }),
          },
          catalog,
        ),
        ...values,
      };
      if (handler.params === undefined && values === undefined) call();
      else call(params as never);
      return;
    }
    const result = dispatcher.dispatch(target, event, store.get(), {
      ...(where === undefined ? {} : { scope: where }),
      locale: context.locale(),
      ...(context.timeZone === undefined ? {} : { timeZone: context.timeZone }),
      ...(values === undefined ? {} : { values }),
    });
    if (result.status === "rejected") reject(result.errors);
  };
  const fire = (event: GenEvent, values?: JsonObject) => dispatch(node, scope, event, values);
  const fireItem = (item: CollectedItem, event: GenEvent) => {
    if (view !== undefined) {
      const target = context.source.getSnapshot().nodes.get(item.id);
      if (target !== undefined) dispatch(target, item.scope, event);
      return;
    }
    const found = findInstance(context.plan.get().root, item.key);
    if (found !== undefined) dispatch(found.node, item.scope, event);
  };
  const stateProp = entry.state;
  const props: Record<string, JsonValue> = { ...resolved.props };
  if (view !== undefined) delete props.ref;
  if (marked && hasOwnProp(entry, "invalid")) props.invalid = true;
  const state =
    stateProp === undefined
      ? undefined
      : {
          value: props[stateProp],
          set(value: JsonValue) {
            // A contained interface changes only by what happens inside it: an overlay that a
            // press, a key or focus on the host's page would close stays as it is.
            if (context.fromHost()) return;
            const path = resolved.statePath;
            if (path !== undefined) {
              store.write(toPointer(path), value, anchorsOf(scope, path, store.get()));
            } else if (view === undefined || node.bind[stateProp] === undefined) {
              local.write(key, value, node.props[stateProp]);
            }
            marks.clear(key);
            fire("change", view === undefined ? undefined : { value });
          },
        };
  const children =
    typeof node.children === "string" || resolved.text !== undefined
      ? resolved.text === ""
        ? undefined
        : resolved.text
      : node.children.length === 0
        ? undefined
        : node.children.map((child) => <NodeView key={child} id={child} />);
  const slots: Record<string, ReactNode> = {};
  const filledSlots = filled.split(" ");
  for (const [slot, ids] of Object.entries(node.slots)) {
    if (view !== undefined && !filledSlots.includes(slot)) continue;
    slots[slot] = ids.map((child) => <NodeView key={child} id={child} />);
  }
  const attrs: NodeAttrs = {
    "data-genui-node": node.id,
    "data-genui-instance": key,
    ...(marked ? { "aria-invalid": "true" } : {}),
    ...(style === undefined ? {} : { style }),
    ...(view === undefined
      ? {}
      : {
          ...(node.show?.from === undefined ? {} : { "data-wui-show-from": node.show.from }),
          ...(node.show?.until === undefined ? {} : { "data-wui-show-until": node.show.until }),
          ...(node.live === undefined ? {} : { "aria-live": node.live }),
        }),
  };
  // This node's parts as they show now (a repeat's included), for an adapter that needs them.
  const parts = (part: string): Instance[] => {
    const instance = context.instance(node, scope);
    if (instance === undefined) return [];
    const name = `${entry.component}.${part}`;
    return [...walkInstances(instance)].filter((found) => found.node.component === name);
  };
  const firstValue = (part: string): string | undefined => {
    const value = parts(part).find((found) => typeof found.resolved.props.value === "string")
      ?.resolved.props.value;
    return typeof value === "string" ? value : undefined;
  };
  const labelOf = (part: string, value: string): string | undefined =>
    parts(part).find((found) => found.resolved.props.value === value)?.resolved.text;
  const items = (part: string): readonly CollectedItem[] => collected[part] ?? [];
  const contentOf = (item: CollectedItem): ReactNode => (
    <ScopeContext.Provider value={item.scope}>
      {item.children.map((child) => (
        <NodeView key={child} id={child} />
      ))}
    </ScopeContext.Provider>
  );
  // GenUI's own form check, for a component that is the form itself: the same collection and
  // marks as the form GenUI wraps a node in, each invalid control's error by its name.
  const checkForm = (): FormCheck => {
    const instance = findInstance(context.plan.get().root, key);
    if (instance === undefined) return { errors: [{ name: node.id, message: strings.invalid }] };
    const collected = collectForm(instance, catalog);
    if (collected.invalid.length === 0) {
      marks.set(NO_MARKS);
      return { values: collected.values };
    }
    marks.set(new Set(collected.invalid.map((control) => control.key)));
    return {
      errors: collected.invalid.map((control) => ({
        name: control.name,
        message: control.reason === "required" ? strings.fieldRequired : strings.fieldInvalid,
      })),
    };
  };
  const only =
    entry.children === "node" || (view !== undefined && props.asChild === true)
      ? node.children[0]
      : undefined;
  const Render = adapter.render;
  const rows: Rows | undefined =
    rowNode?.each === undefined
      ? undefined
      : {
          keys: list.keys,
          draw: (index) => {
            const itemKey = list.keys[index];
            return itemKey === undefined ? null : (
              <RepeatItem
                node={rowNode}
                listRef={rowNode.each?.in ?? ""}
                name={rowNode.each?.as}
                itemKey={itemKey}
                keyPointer={rowNode.each?.key}
                parent={scope}
              />
            );
          },
          empty: rowNode.each.empty === undefined ? null : <NodeView id={rowNode.each.empty} />,
        };
  const draw = (given: Readonly<Record<string, unknown>>) => (
    <Render
      node={node}
      props={props}
      state={state}
      slots={slots}
      fire={fire}
      C={C}
      attrs={given === NOTHING_GIVEN ? attrs : { ...given, ...attrs }}
      rows={rows}
      blocks={view?.blocks}
      locale={context.locale()}
      firstValue={firstValue}
      labelOf={labelOf}
      items={items}
      contentOf={contentOf}
      fireItem={fireItem}
      checkForm={checkForm}
      onlyChild={only === undefined ? undefined : <Handed node={only} />}
      handed={handed?.id === node.id ? handed.props : undefined}
      container={context.container}
    >
      {children}
    </Render>
  );
  if (view !== undefined) {
    // What a part above gives its one child goes on this node's element, its layout around it.
    const box = layoutProps(node.layout, parentFlow);
    const above = handed?.id === node.id ? { ...handed.props, ...outer } : outer;
    const element = (given: Readonly<Record<string, unknown>>) => {
      const own = Object.keys(box.own).length === 0 ? given : { ...box.own, ...given };
      if (node.on.submit === undefined || adapter.submits === true) return draw(own);
      return (
        <form
          {...given}
          onSubmit={(event) => {
            event.preventDefault();
            fire("submit");
          }}
        >
          {draw(box.own)}
        </form>
      );
    };
    const shifts = node.motion?.shift === true;
    const { ref: aboveRef, ...aboveProps } = above;
    const given = shifts ? aboveProps : above;
    const Item = open(box.item === undefined ? undefined : view.parts[box.item.component]);
    const Shift = open(view.parts.Shift);
    const boxed =
      box.item !== undefined ? (
        <Item asChild {...box.item.props} {...given}>
          <Held draw={element} />
        </Item>
      ) : shifts ? (
        <Held draw={element} {...given} />
      ) : (
        element(given)
      );
    return (
      <FlowContext.Provider value={ownFlow}>
        {shifts ? <Shift ref={aboveRef}>{boxed}</Shift> : boxed}
      </FlowContext.Provider>
    );
  }
  const drawn = draw(NOTHING_GIVEN);
  // Its children resolve their layout against it: with layout off, nothing changes.
  const rendered = catalog.layout ? (
    <FlowContext.Provider value={ownFlow}>{drawn}</FlowContext.Provider>
  ) : (
    drawn
  );
  const live = node.live === undefined ? null : <LiveText instance={key} priority={node.live} />;
  if (node.on.submit === undefined || adapter.submits === true) {
    return live === null ? (
      rendered
    ) : (
      <>
        {rendered}
        {live}
      </>
    );
  }
  return (
    <form
      data-genui-form=""
      style={style === undefined ? undefined : NO_BOX}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const instance = findInstance(context.plan.get().root, key);
        if (instance === undefined) return;
        const collected = collectForm(instance, catalog);
        if (collected.invalid.length > 0) {
          marks.set(new Set(collected.invalid.map((control) => control.key)));
          context.speak(strings.invalid, "assertive");
          const first = collected.invalid[0]?.key;
          focusWithin(first === undefined ? null : findByInstance(form, first));
          return;
        }
        marks.set(NO_MARKS);
        fire("submit", collected.values);
      }}
    >
      {rendered}
      {live}
    </form>
  );
}

/** The element of an instance under `root` (keys hold any character: compared, not selected). */
function findByInstance(root: Element, key: string): Element | null {
  for (const element of root.querySelectorAll("[data-genui-instance]")) {
    if (element.getAttribute("data-genui-instance") === key) return element;
  }
  return null;
}

function hasOwnProp(entry: CatalogComponent, prop: string): boolean {
  return Object.hasOwn(entry.props, prop);
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Focuses `element`, or the first thing in it that takes focus; whether anything took it. */
function focusWithin(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  const target = element.matches(FOCUSABLE)
    ? element
    : element.querySelector<HTMLElement>(FOCUSABLE);
  if (target === null) return false;
  target.focus();
  return target.ownerDocument.activeElement === target;
}

function ConfirmationView() {
  const { dispatcher } = useRender();
  const id = useId();
  const { request } = useSyncExternalStore(
    dispatcher.subscribe,
    dispatcher.getState,
    dispatcher.getState,
  );
  if (request === undefined) return null;
  const details = JSON.stringify(request.params, null, 2);
  return (
    <Confirmation
      key={request.id}
      id={`${id}-${request.id}`}
      title={request.title}
      description={request.description}
      destructive
      status={request.status}
      approveLabel={request.approveLabel}
      denyLabel={request.denyLabel}
      focusOnAppear
      initialFocus="deny"
      onApprove={() => dispatcher.approve(request.id)}
      onDeny={() => dispatcher.deny(request.id)}
      details={details === "{}" ? undefined : <pre>{details}</pre>}
    />
  );
}

function Announcements({
  status,
  drawn,
  politeness,
}: {
  status: GenTree["status"];
  drawn: boolean;
  politeness: "polite" | "assertive" | "off";
}) {
  const { strings, speak } = useRender();
  const announced = useRef(false);
  useEffect(() => {
    if (politeness === "off") return;
    if (status === "streaming" && drawn && !announced.current) {
      announced.current = true;
      speak(strings.updating, politeness);
    } else if (status === "complete" && announced.current) {
      announced.current = false;
      speak(strings.ready, politeness);
    }
  }, [status, drawn, speak, strings, politeness]);
  return null;
}

/** The instance keys around the focused element, innermost first. */
function focusChain(element: Element | null, region: Element): string[] {
  const chain: string[] = [];
  for (
    let current = element;
    current !== null && current !== region;
    current = current.parentElement
  ) {
    const key = current.getAttribute("data-genui-instance");
    if (key !== null) chain.push(key);
  }
  return chain;
}

/** What a person does on a page: in a contained interface, what lands outside it is the host's. */
const HOST_EVENTS = [
  "pointerdown",
  "mousedown",
  // An overlay may close as the press is let go, not as it begins.
  "pointerup",
  "mouseup",
  "click",
  "keydown",
  "focusin",
  "scroll",
] as const;

/** A contained interface's layer draws no box of its own: what it holds is laid out in its place. */
const LAYER = { display: "contents" } as const;

/** Renders a generated interface: a whole document, or a stream as it arrives. */
export function GenUI(props: GenUIProps) {
  return (
    <AiProvider>
      <Renderer {...props} />
    </AiProvider>
  );
}

export function Renderer(props: GenUIProps & { readonly view?: ViewHost }) {
  const viewed = props.view !== undefined;
  const { catalog, components, document, stream, label, className } = props;
  const contained = props.contained === true;
  // A contained interface's own layer, at the end of its region: what a Portal holds goes there.
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const container = contained ? layer : undefined;
  /** Set while an event on the host's page, outside the region, is being handled. */
  const host = useRef(false);
  const extra = props.adapters;
  // The host's adapters add to the built-in ones: a built-in one is never replaced.
  const allAdapters = useMemo(
    // A view's own draw its components as the compiler writes them.
    () =>
      extra === undefined
        ? adapters
        : viewed
          ? { ...adapters, ...extra }
          : { ...extra, ...adapters },
    [extra, viewed],
  );
  const politeness = props.politeness ?? "polite";
  const latest = useRef(props);
  latest.current = props;

  const source = useMemo<GenSource>(() => {
    if (stream !== undefined) return stream;
    if (document === undefined) return staticSource(EMPTY_TREE);
    if (isTree(document)) return staticSource(document);
    return staticSource(validateDocument(document, catalog).tree ?? EMPTY_TREE);
  }, [stream, document, catalog]);
  const tree = useSyncExternalStore(source.subscribe, source.getSnapshot, source.getSnapshot);

  // A new document or stream starts from its own data: the user's changes to another are gone.
  const { data, local, marks } = useMemo(
    () => ({
      data: viewed
        ? createHostStore(() => latest.current.view)
        : createDataStore(source.getSnapshot().data, (next) => latest.current.onDataChange?.(next)),
      local: createLocalStore(),
      marks: createMarks(),
    }),
    [source, viewed],
  );
  const hostData = props.view?.data;
  useEffect(() => {
    if (!viewed) data.setBase(tree.data);
  }, [data, tree.data, viewed]);
  // The application's data is read as it is; those who show it are told before the page is painted.
  useLayoutEffect(() => {
    if (viewed) data.setBase(hostData as JsonObject);
  }, [data, hostData, viewed]);

  const [dispatcher] = useState(() =>
    createActionDispatcher({
      catalog,
      onAction(action, params, context) {
        const handlers = latest.current.actions;
        const handler =
          handlers !== undefined && Object.hasOwn(handlers, action) ? handlers[action] : undefined;
        return handler !== undefined
          ? handler(params, context)
          : latest.current.onAction?.(action, params, context);
      },
    }),
  );

  const strings = useMemo(() => ({ ...DEFAULT_GENUI_STRINGS, ...props.strings }), [props.strings]);
  const announcer = useAnnouncer();
  const timeZone = props.timeZone;
  const hostLocale = props.locale;

  const context = useMemo<RenderContext>(() => {
    const locale = () => source.getSnapshot().locale ?? hostLocale ?? "en";
    const env = (current: JsonObject): RenderEnv => ({
      data: current,
      locale: locale(),
      ...(timeZone === undefined ? {} : { timeZone }),
      local: local.read,
    });
    const subscribe = (listener: () => void) => {
      const offData = data.subscribe(listener);
      const offLocal = local.subscribe(listener);
      return () => {
        offData();
        offLocal();
      };
    };
    let planned:
      | { tree: GenTree; data: JsonObject; version: number; locale: string; plan: Expansion }
      | undefined;
    const plan: Store<Expansion> = {
      get() {
        const now = source.getSnapshot();
        const current = data.get();
        const version = local.get();
        const language = locale();
        if (
          planned === undefined ||
          planned.tree !== now ||
          planned.data !== current ||
          planned.version !== version ||
          planned.locale !== language
        ) {
          planned = {
            tree: now,
            data: current,
            version,
            locale: language,
            plan: expandTree(now, catalog, env(current)),
          };
        }
        return planned.plan;
      },
      subscribe(listener) {
        const offSource = source.subscribe(listener);
        const offRest = subscribe(listener);
        return () => {
          offSource();
          offRest();
        };
      },
    };
    return {
      catalog,
      components,
      adapters: allAdapters,
      source,
      data,
      local,
      marks,
      plan,
      subscribe,
      env,
      locale,
      timeZone,
      dispatcher,
      strings,
      reject: (errors) => latest.current.onReject?.(errors),
      speak: (text, priority) => announcer?.announce(text, { priority }),
      container,
      fromHost: () => host.current,
      view: viewed ? () => latest.current.view as ViewHost : undefined,
      instance: (node, scope) =>
        viewed
          ? expandNode(source.getSnapshot(), catalog, env(data.get()), node, scope).root
          : findInstance(plan.get().root, instanceKey(node.id, scope)),
    };
  }, [
    catalog,
    components,
    allAdapters,
    source,
    data,
    local,
    marks,
    dispatcher,
    strings,
    announcer,
    timeZone,
    hostLocale,
    container,
    viewed,
  ]);

  // Focus: remember where it is in the interface; when an update removes it, move it to the
  // nearest node around it that is still there (or the region itself), never to the page.
  const region = useRef<HTMLDivElement>(null);
  const chain = useRef<string[]>([]);
  useEffect(() => {
    const element = region.current;
    if (element === null) return;
    const onFocusIn = (event: FocusEvent) => {
      chain.current = focusChain(event.target as Element, element);
    };
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && !element.contains(next)) chain.current = [];
    };
    element.addEventListener("focusin", onFocusIn);
    element.addEventListener("focusout", onFocusOut);
    return () => {
      element.removeEventListener("focusin", onFocusIn);
      element.removeEventListener("focusout", onFocusOut);
    };
  }, []);
  // A contained interface: notes each press, key, focus and scroll on the page, before anything on
  // the page hears it (on the window, capturing), as the host's when it lands outside the region,
  // until the event has been handled everywhere.
  useEffect(() => {
    const element = region.current;
    if (!contained || element === null) return;
    const page = element.ownerDocument.defaultView;
    if (page === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let heard: Event | undefined;
    const note = (event: Event) => {
      // One sent on while another is still being handled (an Escape pressed with the focus on
      // nothing, which Core hands to the overlay on top) is that other one, wherever it lands.
      if (heard !== undefined && heard !== event && heard.eventPhase !== 0) return;
      heard = event;
      const target = event.target;
      host.current = !(target instanceof Node && element.contains(target));
      clearTimeout(timer);
      timer = setTimeout(() => {
        host.current = false;
      }, 0);
    };
    for (const type of HOST_EVENTS) page.addEventListener(type, note, true);
    return () => {
      clearTimeout(timer);
      host.current = false;
      for (const type of HOST_EVENTS) page.removeEventListener(type, note, true);
    };
  }, [contained]);
  // Subscribed so that this runs after every change of the data as well as of the tree.
  useSyncExternalStore(data.subscribe, data.get, data.get);
  useLayoutEffect(() => {
    const element = region.current;
    if (element === null || chain.current.length === 0) return;
    const active = element.ownerDocument.activeElement;
    if (active !== null && active !== element.ownerDocument.body && element.contains(active))
      return;
    if (active !== null && active !== element.ownerDocument.body) {
      chain.current = [];
      return;
    }
    for (const key of chain.current) {
      if (focusWithin(findByInstance(element, key))) return;
    }
    element.tabIndex = -1;
    element.focus();
  });

  const streaming = tree.status === "streaming";
  if (viewed) {
    return (
      <BareContext.Provider value={true}>
        <Context.Provider value={context}>
          <div
            ref={region}
            data-genui-view=""
            style={LAYER}
            {...(contained ? { [OVERLAY_FALLBACK_ATTRIBUTE]: "fallback" } : {})}
          >
            {tree.root === undefined ? null : <NodeView id={tree.root} />}
            {contained ? <div ref={setLayer} data-genui-layer="" style={LAYER} /> : null}
          </div>
        </Context.Provider>
      </BareContext.Provider>
    );
  }
  return (
    <Context.Provider value={context}>
      <div
        ref={region}
        data-genui=""
        data-state={tree.status}
        aria-busy={streaming || undefined}
        {...(label === undefined ? {} : { role: "region", "aria-label": label })}
        // Core keeps every overlay inside on its fallback path: no top layer, no inert page.
        {...(contained ? { [OVERLAY_FALLBACK_ATTRIBUTE]: "fallback" } : {})}
        className={className}
      >
        {tree.root === undefined ? null : <NodeView id={tree.root} />}
        {contained ? <div ref={setLayer} data-genui-layer="" style={LAYER} /> : null}
      </div>
      <ConfirmationView />
      <Announcements status={tree.status} drawn={tree.nodes.size > 0} politeness={politeness} />
    </Context.Provider>
  );
}
