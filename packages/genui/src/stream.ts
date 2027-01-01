/*
 * Streaming. Two ways a model may send an interface while it writes it:
 *
 * - a document, as JSON text in chunks (`createDocumentStream`): read incrementally, a node shows
 *   as soon as its id and component are known, a string prop or text as far as it has come;
 * - patches, one JSON operation per line (`createPatchStream`), id-addressed: add a node, set a
 *   prop, append text, append a child, remove, set or move data, set the root, bind, handle an
 *   event, set another of a node's fields (`when`, `each`, `loading`, `error`, `live`).
 *
 * After every chunk the stream holds a valid tree (`GenTree`): only what the catalog allows,
 * reachable from the root, children not yet written listed so a renderer can hold their place.
 * A node that did not change is the same object as in the tree before, so a renderer that
 * memoizes by identity re-renders only what moved. Nothing here throws on a truncated stream.
 *
 * A node is held back (its parent shows a placeholder) until a field past its `when` and `each`
 * has begun, or it is complete: drawn before its condition or its list is known, it could show
 * what it should not, or show once what should repeat. The schema orders `when` and `each` right
 * after `component`, so a model that follows it shows nodes as early as before. A binding or
 * expression is used only once it is complete.
 */

import type { Catalog } from "./catalog/catalog";
import {
  GENUI_FORMAT,
  GENUI_MINOR_VERSION,
  GENUI_VERSION,
  type GenDocumentInput,
  type GenError,
  type GenEvent,
  type GenNode,
  type GenTree,
  genError,
  isValidId,
  type JsonObject,
  type JsonValue,
  parseVersion,
} from "./format";
import {
  defineOwn,
  getAt,
  hasOwn,
  isPlainObject,
  jsonEqual,
  parsePointer,
  sanitizeJson,
  setAt,
} from "./json";
import { PartialJson } from "./partial-json";
import {
  buildTree,
  type DocumentHeader,
  type Incomplete,
  readHeader,
  validateData,
  validateNode,
} from "./validate";

/** Anything a renderer can follow: a stream, or a fixed tree wrapped by `staticSource`. */
export interface GenSource {
  getSnapshot(): GenTree;
  subscribe(listener: () => void): () => void;
}

export interface GenStream extends GenSource {
  /** Reads the next chunk of text; returns the tree after it. */
  push(chunk: string): GenTree;
  /** The text is over: the tree is final, and checked as a complete document. */
  end(): GenTree;
}

/** Whether two nodes say the same thing: then the earlier object is kept. */
export function sameNode(a: GenNode, b: GenNode): boolean {
  return (
    a.id === b.id &&
    a.component === b.component &&
    a.streaming === b.streaming &&
    a.slot === b.slot &&
    jsonEqual(a.props, b.props) &&
    jsonEqual(a.children, b.children) &&
    jsonEqual(a.slots, b.slots) &&
    jsonEqual(a.bind, b.bind) &&
    jsonEqual(a.on, b.on) &&
    jsonEqual(a.when, b.when) &&
    jsonEqual(a.each, b.each) &&
    jsonEqual(a.loading, b.loading) &&
    jsonEqual(a.error, b.error) &&
    a.live === b.live &&
    jsonEqual(a.layout, b.layout) &&
    jsonEqual(a.at, b.at) &&
    jsonEqual(a.show, b.show) &&
    jsonEqual(a.motion, b.motion)
  );
}

const EMPTY: GenTree = {
  root: undefined,
  nodes: new Map(),
  data: {},
  status: "streaming",
  errors: [],
};

function emitter() {
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit() {
      for (const listener of [...listeners]) listener();
    },
  };
}

/** A fixed tree as a source. */
export function staticSource(tree: GenTree): GenSource {
  return { getSnapshot: () => tree, subscribe: () => () => {} };
}

/** The fields that decide whether and how often a node shows, and what comes before them. */
const HEAD_FIELDS = new Set(["id", "component", "slot", "when", "each"]);

/**
 * What of `raw` may still change: values the reader has not finished. `hold`: the node must wait
 * whole, since its `when` or `each` is not yet complete.
 */
function viewOf(
  raw: Record<string, unknown>,
  parser: PartialJson,
): { view: Record<string, unknown>; incomplete: Incomplete; hold: boolean } {
  const open = parser.openString();
  let view = raw;
  const copy = () => {
    if (view === raw) {
      view = {};
      for (const key of Object.keys(raw)) defineOwn(view, key, raw[key]);
    }
    return view;
  };
  const incomplete: { props?: Set<string>; text?: boolean; id?: boolean; component?: boolean } = {};
  const writing = (value: unknown) =>
    typeof value === "object" && value !== null && parser.isOpen(value);
  // Until a field past `when` and `each` has begun, either may still come: the node waits.
  if (
    Object.keys(raw).every((key) => HEAD_FIELDS.has(key)) ||
    (open?.container === raw && (open.key === "when" || open.key === "each")) ||
    writing(raw.when) ||
    writing(raw.each)
  ) {
    return { view, incomplete, hold: true };
  }
  if (open !== undefined) {
    if (open.container === raw) {
      if (open.key === "id") incomplete.id = true;
      else if (open.key === "component") incomplete.component = true;
      else if (open.key === "children") incomplete.text = true;
      else delete copy()[open.key as string];
    } else if (open.container === raw.props) {
      incomplete.props = new Set([open.key as string]);
    } else if (open.container === raw.children && Array.isArray(raw.children)) {
      copy().children = raw.children.slice(0, -1);
    }
  }
  for (const field of ["loading", "error"]) if (writing(raw[field])) delete copy()[field];
  if (isPlainObject(raw.props)) {
    // An expression object in props is refused once complete; while written, it is not there yet.
    for (const [key, value] of Object.entries(raw.props)) {
      if (writing(value)) {
        const props: Record<string, unknown> = {};
        for (const other of Object.keys(raw.props))
          if (other !== key) defineOwn(props, other, raw.props[other]);
        copy().props = props;
      }
    }
  }
  if (isPlainObject(raw.bind)) {
    const bindings = raw.bind;
    const unfinished = Object.keys(bindings).filter(
      (key) => writing(bindings[key]) || (open?.container === bindings && open.key === key),
    );
    if (unfinished.length > 0) {
      const bind: Record<string, unknown> = {};
      for (const key of Object.keys(bindings))
        if (!unfinished.includes(key)) defineOwn(bind, key, bindings[key]);
      copy().bind = bind;
    }
  }
  if (raw.on !== undefined && parser.isOpen(raw.on)) delete copy().on;
  else if (isPlainObject(raw.on)) {
    for (const [event, handler] of Object.entries(raw.on)) {
      if (parser.isOpen(handler) || (isPlainObject(handler) && parser.isOpen(handler.params))) {
        const on: Record<string, unknown> = {};
        for (const key of Object.keys(raw.on)) if (key !== event) defineOwn(on, key, raw.on[key]);
        copy().on = on;
      }
    }
  }
  return { view, incomplete, hold: false };
}

/**
 * A streamed document's header: read as `readHeader` reads it, except that a version or locale
 * still being written is not yet wrong (this package's version is assumed until it is complete).
 */
function headerOf(
  raw: Record<string, unknown>,
  parser: PartialJson,
  ended: boolean,
  errors: GenError[],
): DocumentHeader {
  const open = parser.openString();
  const view: Record<string, unknown> = {};
  for (const key of Object.keys(raw)) defineOwn(view, key, raw[key]);
  if (!ended) {
    if (open?.container === raw && open.key === "locale") delete view.locale;
    if (view.version === undefined || (open?.container === raw && open.key === "version"))
      view.version = GENUI_FORMAT;
  }
  return readHeader(view, errors);
}

/** Reads a document as JSON text in chunks. */
export function createDocumentStream(catalog: Catalog): GenStream {
  const parser = new PartialJson();
  const events = emitter();
  const cache = new WeakMap<
    object,
    {
      version: number;
      open: boolean;
      lenient: boolean;
      node: GenNode | undefined;
      errors: readonly GenError[];
    }
  >();
  let previous = new Map<string, GenNode>();
  let dataCache: { raw: object; version: number; data: JsonObject; errors: GenError[] } | undefined;
  let read = 0;
  let ended = false;
  let tree: GenTree = EMPTY;
  const streamErrors: GenError[] = [];

  const snapshot = (): GenTree => {
    const raw = parser.root;
    const errors: GenError[] = [...streamErrors];
    const nodes = new Map<string, GenNode>();
    if (!isPlainObject(raw)) {
      return { ...EMPTY, status: ended ? "complete" : "streaming", errors };
    }
    const header = headerOf(raw, parser, ended, errors);
    if (header.unsupported) return { ...EMPTY, status: ended ? "complete" : "streaming", errors };
    const lenient = header.lenient;
    const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : [];
    const count = Math.min(rawNodes.length, catalog.limits.maxNodes);
    if (rawNodes.length > catalog.limits.maxNodes) {
      errors.push(
        genError(
          "too-many-nodes",
          "nodes",
          `More than ${catalog.limits.maxNodes} nodes.`,
          "Show less at once.",
        ),
      );
    }
    for (let index = 0; index < count; index++) {
      const rawNode = rawNodes[index];
      if (!isPlainObject(rawNode)) continue;
      const open = !ended && parser.isOpen(rawNode);
      const version = parser.version(rawNode);
      let result = cache.get(rawNode);
      if (
        result === undefined ||
        result.version !== version ||
        result.open !== open ||
        result.lenient !== lenient
      ) {
        const { view, incomplete, hold } = open
          ? viewOf(rawNode, parser)
          : { view: rawNode, incomplete: {}, hold: false };
        const checked = hold
          ? { node: undefined, errors: [] }
          : validateNode(view, catalog, `nodes.${index}`, { streaming: open, incomplete, lenient });
        result = { version, open, lenient, node: checked.node, errors: checked.errors };
        cache.set(rawNode, result);
      }
      errors.push(...result.errors);
      let node = result.node;
      if (node === undefined) continue;
      if (nodes.has(node.id)) {
        if (!open) {
          errors.push(
            genError(
              "duplicate-id",
              `nodes.${index}.id`,
              `"${node.id}" is used twice.`,
              "Give every node its own id.",
              node.id,
            ),
          );
        }
        continue;
      }
      const before = previous.get(node.id);
      if (before !== undefined && before !== node && sameNode(before, node)) {
        node = before;
        result.node = before;
      }
      nodes.set(node.id, node);
    }
    previous = nodes;

    let data: JsonObject = {};
    if (isPlainObject(raw.data)) {
      const version = parser.version(raw.data);
      if (dataCache === undefined || dataCache.raw !== raw.data || dataCache.version !== version) {
        const checked = validateData(raw.data, catalog);
        dataCache = { raw: raw.data, version, data: checked.data, errors: checked.errors };
      }
      data = dataCache.data;
      if (!ended && parser.isOpen(raw.data)) {
        // Data still arriving: its problems are reported once it is complete.
      } else errors.push(...dataCache.errors);
    }
    const open = parser.openString();
    const rootWritten =
      typeof raw.root === "string" && !(open?.container === raw && open.key === "root");
    let root = rootWritten && isValidId(raw.root) ? (raw.root as string) : undefined;
    if (raw.root !== undefined && rootWritten && root === undefined) {
      errors.push(
        genError(
          "invalid-id",
          "root",
          "root is a node id.",
          "Set root to the id of the outermost node.",
        ),
      );
    }
    if (root === undefined && !ended) root = nodes.keys().next().value;
    const built = buildTree(nodes, root, catalog, !ended);
    errors.push(...built.errors);
    return {
      root,
      nodes: built.nodes,
      data,
      status: ended ? "complete" : "streaming",
      errors,
      ...(header.locale === undefined ? {} : { locale: header.locale }),
      minor: header.minor,
    };
  };

  return {
    push(chunk) {
      if (ended) return tree;
      if (read + chunk.length > catalog.limits.maxDocumentChars) {
        if (!streamErrors.some((error) => error.code === "document-too-large")) {
          streamErrors.push(
            genError(
              "document-too-large",
              "",
              `The document is longer than ${catalog.limits.maxDocumentChars} characters; the rest is ignored.`,
              "Send a smaller document.",
            ),
          );
        }
        const room = catalog.limits.maxDocumentChars - read;
        chunk = chunk.slice(0, Math.max(0, room));
      }
      read += chunk.length;
      const hadError = parser.error !== undefined;
      parser.push(chunk);
      if (!hadError && parser.error !== undefined) {
        streamErrors.push(
          genError(
            "invalid-json",
            "",
            `The JSON is malformed: ${parser.error}.`,
            "Write valid JSON.",
          ),
        );
      }
      tree = snapshot();
      events.emit();
      return tree;
    },
    end() {
      if (ended) return tree;
      parser.end();
      ended = true;
      if (parser.root === undefined && streamErrors.length === 0) {
        streamErrors.push(
          genError("invalid-document", "", "No document was sent.", "Send a JSON document."),
        );
      }
      tree = snapshot();
      events.emit();
      return tree;
    },
    getSnapshot: () => tree,
    subscribe: events.subscribe,
  };
}

/** One operation of a patch stream. */
export type GenOp =
  | { op: "add"; node: Record<string, unknown>; parent?: string; index?: number }
  | { op: "set"; id: string; prop: string; value: JsonValue | null }
  | { op: "text"; id: string; text: string }
  | { op: "append"; id: string; text: string }
  | { op: "child"; id: string; child: string; index?: number }
  | { op: "remove"; id: string }
  | { op: "data"; path: string; value: JsonValue | null }
  | { op: "root"; id: string }
  | { op: "bind"; id: string; prop: string; path: string | null }
  | { op: "on"; id: string; event: GenEvent; action: string | null; params?: JsonObject }
  | { op: "move"; from: string; path: string }
  | { op: "field"; id: string; field: GenField; value: JsonValue | null };

/**
 * The node fields the `field` operation sets (props, bindings, handlers and children have their
 * own). `layout` only in a catalog with `layout: true`, so it is not in `GEN_FIELDS`.
 */
export type GenField =
  "when" | "each" | "loading" | "error" | "live" | "slot" | "layout" | "at" | "show" | "motion";
export const GEN_FIELDS: readonly GenField[] = ["when", "each", "loading", "error", "live", "slot"];

/** The fields the `field` operation sets in this catalog. */
export function fieldsOf(catalog: Catalog): readonly GenField[] {
  if (!catalog.layout && !catalog.motion) return GEN_FIELDS;
  return [
    ...GEN_FIELDS,
    ...(catalog.layout ? (["layout", "at", "show"] as const) : []),
    ...(catalog.motion ? (["motion"] as const) : []),
  ];
}

export const GEN_OPS = [
  "add",
  "set",
  "text",
  "append",
  "child",
  "remove",
  "data",
  "move",
  "root",
  "bind",
  "on",
  "field",
] as const;

interface PatchState {
  readonly root: string | undefined;
  readonly nodes: ReadonlyMap<string, GenNode>;
  readonly data: JsonObject;
}

/** A validated node as the raw shape it came from, for re-validating it with one change. */
function rawOf(node: GenNode): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    id: node.id,
    component: node.component,
    props: { ...node.props },
    children:
      typeof node.children === "string"
        ? node.children
        : [...node.children, ...Object.values(node.slots).flat()],
    bind: { ...node.bind },
    on: { ...node.on },
  };
  for (const field of [...GEN_FIELDS, "layout", "at", "show", "motion"] as const) {
    if (node[field] !== undefined) raw[field] = node[field];
  }
  return raw;
}

function opError(at: string, message: string, hint: string, nodeId?: string): GenError {
  return genError("invalid-op", at, message, hint, nodeId);
}

/** What each operation is written with: a complete one, the keys it needs, and those it may have. */
const OP_FORMS: Readonly<
  Record<
    (typeof GEN_OPS)[number],
    { needs: readonly string[]; may?: readonly string[]; as: string }
  >
> = {
  add: {
    needs: ["node"],
    may: ["parent", "index"],
    as: '{ "op": "add", "node": { "id": "note", "component": "Text", "children": "Hi" }, "parent": "page", "index": 0 }',
  },
  set: {
    needs: ["id", "prop", "value"],
    as: '{ "op": "set", "id": "grid", "prop": "columns", "value": 2 }',
  },
  text: { needs: ["id", "text"], as: '{ "op": "text", "id": "note", "text": "Hello" }' },
  append: { needs: ["id", "text"], as: '{ "op": "append", "id": "note", "text": " again" }' },
  child: {
    needs: ["id", "child"],
    may: ["index"],
    as: '{ "op": "child", "id": "page", "child": "note", "index": 0 }',
  },
  remove: { needs: ["id"], as: '{ "op": "remove", "id": "note" }' },
  data: {
    needs: ["path", "value"],
    as: '{ "op": "data", "path": "/form/email", "value": "a@b.c" }',
  },
  root: { needs: ["id"], as: '{ "op": "root", "id": "page" }' },
  bind: {
    needs: ["id", "prop", "path"],
    as: '{ "op": "bind", "id": "note", "prop": "children", "path": "/title" }',
  },
  on: {
    needs: ["id", "event", "action"],
    may: ["params"],
    as: '{ "op": "on", "id": "go", "event": "press", "action": "open", "params": { "id": 1 } }',
  },
  move: { needs: ["from", "path"], as: '{ "op": "move", "from": "/items/2", "path": "/items/0" }' },
  field: {
    needs: ["id", "field", "value"],
    as: '{ "op": "field", "id": "grid", "field": "when", "value": "/ready" }',
  },
};
/** A complete operation of each kind, as it is written. */
export const OP_EXAMPLES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(OP_FORMS).map(([op, { as }]) => [op, as]),
);

/** Why an operation cannot be read as it is written: a key it needs or does not know. */
function misformed(raw: Record<string, unknown>, at: string, lenient: boolean): GenError[] {
  const form = OP_FORMS[raw.op as (typeof GEN_OPS)[number]];
  const known = ["op", ...form.needs, ...(form.may ?? [])];
  const missing = form.needs.filter((key) => raw[key] === undefined);
  const unknown = Object.keys(raw).filter((key) => raw[key] !== undefined && !known.includes(key));
  if (missing.length === 0 && (unknown.length === 0 || lenient)) return [];
  const words = [
    ...(missing.length === 0 ? [] : [`needs ${missing.map((key) => `"${key}"`).join(", ")}`]),
    ...(unknown.length === 0
      ? []
      : [`has no ${unknown.map((key) => `"${key.slice(0, 40)}"`).join(", ")}`]),
  ];
  return [
    opError(
      at,
      `${String(raw.op)} ${words.join(" and ")}.`,
      `Write it so: ${form.as}.`,
      typeof raw.id === "string" ? raw.id : undefined,
    ),
  ];
}

/**
 * `state` with `op` applied, or `state` itself (and an error) when the op is invalid. `partial`:
 * the op is still being written; its strings may be cut short.
 */
export function applyOp(
  state: PatchState,
  raw: unknown,
  catalog: Catalog,
  at: string,
  errors: GenError[],
  partial: { incomplete?: Incomplete; streaming?: boolean; lenient?: boolean } = {},
): PatchState {
  if (
    isPlainObject(raw) &&
    typeof raw.op === "string" &&
    partial.lenient === true &&
    !(GEN_OPS as readonly string[]).includes(raw.op)
  ) {
    errors.push(
      genError(
        "unknown-field",
        `${at}.op`,
        `"${raw.op.slice(0, 40)}" is not an operation of this version.`,
        "A newer version's operation: ignored here.",
        undefined,
        "warning",
      ),
    );
    return state;
  }
  if (
    !isPlainObject(raw) ||
    typeof raw.op !== "string" ||
    !(GEN_OPS as readonly string[]).includes(raw.op)
  ) {
    errors.push(
      opError(at, "Not an operation.", `Write { "op": one of ${GEN_OPS.join(", ")}, … }.`),
    );
    return state;
  }
  // Whole, an operation that cannot be read is said, never passed over.
  if (partial.streaming !== true) {
    const problems = misformed(raw, at, partial.lenient === true);
    if (problems.length > 0) {
      errors.push(...problems);
      return state;
    }
  }
  const nodes = state.nodes;
  const target = (): GenNode | undefined => {
    const node = typeof raw.id === "string" ? nodes.get(raw.id) : undefined;
    if (node === undefined && !partial.streaming) {
      errors.push(
        opError(
          `${at}.id`,
          `${JSON.stringify(raw.id)?.slice(0, 70)} is not a node.`,
          "Add the node first.",
          undefined,
        ),
      );
    }
    return node;
  };
  const replace = (next: GenNode | undefined, previous: GenNode): PatchState => {
    if (next === undefined || sameNode(previous, next)) return state;
    const map = new Map(nodes);
    map.set(next.id, next);
    return { ...state, nodes: map };
  };
  const revalidate = (
    node: GenNode,
    change: (raw: Record<string, unknown>) => void,
  ): PatchState => {
    const draft = rawOf(node);
    change(draft);
    const result = validateNode(draft, catalog, `nodes.${node.id}`, partial);
    errors.push(...result.errors);
    // An op that changes a node is all or nothing: one refused part leaves the node as it was.
    if (result.errors.some((error) => error.severity === "error")) return state;
    return replace(result.node, node);
  };

  /** A view's node put in a place, out of the one it had: its editor moves nodes about. */
  const placeChild = (parent: GenNode, child: string, wanted: unknown): PatchState => {
    const refuse = (path: string, message: string, hint: string) => {
      errors.push(opError(`${at}.${path}`, message, hint, parent.id));
      return state;
    };
    if (!nodes.has(child)) return refuse("child", `"${child}" is not a node.`, "Add it first.");
    const seen = new Set<string>();
    const holds = (id: string): boolean => {
      if (id === parent.id) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      const node = nodes.get(id);
      return node !== undefined && typeof node.children !== "string" && node.children.some(holds);
    };
    if (holds(child))
      return refuse("child", "A node cannot go into itself.", "Name another parent.");
    const map = new Map(nodes);
    for (const [id, other] of nodes)
      if (typeof other.children !== "string" && other.children.includes(child))
        map.set(id, { ...other, children: other.children.filter((each) => each !== child) });
    const held = map.get(parent.id) as GenNode;
    const children = typeof held.children === "string" ? [] : [...held.children];
    if (
      wanted !== undefined &&
      !(
        Number.isInteger(wanted) &&
        (wanted as number) >= 0 &&
        (wanted as number) <= children.length
      )
    )
      return refuse(
        "index",
        `${JSON.stringify(wanted)?.slice(0, 20)} is no place among its children.`,
        `Give 0 to ${children.length}, or leave index out for the end.`,
      );
    children.splice((wanted as number | undefined) ?? children.length, 0, child);
    map.set(parent.id, { ...held, children });
    return { ...state, nodes: map };
  };

  switch (raw.op) {
    case "add": {
      const result = validateNode(raw.node, catalog, `${at}.node`, partial);
      errors.push(...result.errors);
      const node = result.node;
      if (node === undefined) return state;
      if (nodes.has(node.id)) {
        errors.push(
          genError(
            "duplicate-id",
            `${at}.node.id`,
            `"${node.id}" is already a node.`,
            "Use set, text or append to change it, or a new id.",
            node.id,
          ),
        );
        return state;
      }
      if (nodes.size >= catalog.limits.maxNodes) {
        errors.push(
          genError(
            "too-many-nodes",
            at,
            `More than ${catalog.limits.maxNodes} nodes.`,
            "Show less at once.",
          ),
        );
        return state;
      }
      const map = new Map(nodes);
      map.set(node.id, node);
      let next: PatchState = { ...state, nodes: map, root: state.root ?? node.id };
      if (raw.parent !== undefined) {
        next = applyOp(
          next,
          { op: "child", id: raw.parent, child: node.id, index: raw.index },
          catalog,
          at,
          errors,
          partial,
        );
      }
      return next;
    }
    case "set": {
      const node = target();
      if (node === undefined || typeof raw.prop !== "string") return state;
      if (!hasOwn(raw, "value")) return state;
      return revalidate(node, (draft) => {
        const props = draft.props as Record<string, unknown>;
        if (raw.value === null) delete props[raw.prop as string];
        else defineOwn(props, raw.prop as string, raw.value);
      });
    }
    case "text":
    case "append": {
      const node = target();
      if (node === undefined) return state;
      if (typeof raw.text !== "string") {
        errors.push(
          opError(`${at}.text`, "text is a string.", "Write the text as a string.", node.id),
        );
        return state;
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        errors.push(
          opError(
            at,
            `"${node.id}" holds child nodes, not text.`,
            "Add a Text node instead.",
            node.id,
          ),
        );
        return state;
      }
      const before = typeof node.children === "string" ? node.children : "";
      return revalidate(node, (draft) => {
        draft.children = raw.op === "append" ? before + raw.text : raw.text;
      });
    }
    case "child": {
      const node = target();
      if (node === undefined) return state;
      if (!isValidId(raw.child)) {
        errors.push(
          opError(`${at}.child`, "child is a node id.", "Give the id of a node.", node.id),
        );
        return state;
      }
      if (typeof node.children === "string" && node.children !== "") {
        errors.push(
          opError(
            at,
            `"${node.id}" holds text, not child nodes.`,
            "Give it no text, or use another parent.",
            node.id,
          ),
        );
        return state;
      }
      if (catalog.trusted) return placeChild(node, raw.child, raw.index);
      const children = typeof node.children === "string" ? [] : [...node.children];
      if (children.includes(raw.child)) return state;
      const index =
        typeof raw.index === "number" &&
        Number.isInteger(raw.index) &&
        raw.index >= 0 &&
        raw.index <= children.length
          ? raw.index
          : children.length;
      children.splice(index, 0, raw.child);
      return revalidate(node, (draft) => {
        draft.children = children;
      });
    }
    case "remove": {
      const node = target();
      if (node === undefined) return state;
      const gone = new Set<string>();
      const walk = (id: string, depth: number) => {
        if (gone.has(id) || depth > catalog.limits.maxDepth) return;
        gone.add(id);
        const child = nodes.get(id);
        if (child === undefined) return;
        if (typeof child.children !== "string") {
          for (const grandchild of child.children) walk(grandchild, depth + 1);
        }
        for (const filler of Object.values(child.slots).flat()) walk(filler, depth + 1);
        if (child.each?.empty !== undefined) walk(child.each.empty, depth + 1);
      };
      walk(node.id, 0);
      const map = new Map<string, GenNode>();
      for (const [id, other] of nodes) {
        if (gone.has(id)) continue;
        const inChildren =
          typeof other.children !== "string" && other.children.some((child) => gone.has(child));
        const inSlots = Object.values(other.slots).some((ids) =>
          ids.some((child) => gone.has(child)),
        );
        if (!inChildren && !inSlots) {
          map.set(id, other);
          continue;
        }
        const slots: Record<string, string[]> = {};
        for (const [slot, ids] of Object.entries(other.slots)) {
          const kept = ids.filter((child) => !gone.has(child));
          if (kept.length > 0) slots[slot] = kept;
        }
        map.set(id, {
          ...other,
          children:
            typeof other.children === "string"
              ? other.children
              : other.children.filter((child) => !gone.has(child)),
          slots,
        });
      }
      return {
        ...state,
        nodes: map,
        root: state.root !== undefined && gone.has(state.root) ? undefined : state.root,
      };
    }
    case "data": {
      const segments = parsePointer(raw.path);
      if (segments === undefined) {
        errors.push(
          genError(
            "invalid-binding",
            `${at}.path`,
            `${JSON.stringify(raw.path)?.slice(0, 70)} is not a data path.`,
            'Give a JSON Pointer such as "/form/email".',
          ),
        );
        return state;
      }
      if (!hasOwn(raw, "value")) return state;
      const valueErrors: GenError[] = [];
      const value =
        raw.value === null
          ? undefined
          : sanitizeJson(raw.value, `${at}.value`, valueErrors, catalog.limits.maxStringLength);
      errors.push(...valueErrors);
      if (raw.value !== null && value === undefined) return state;
      const data = setAt(state.data, segments, value);
      if (JSON.stringify(data).length > catalog.limits.maxDataChars) {
        errors.push(
          genError(
            "invalid-data",
            `${at}.value`,
            `data would be larger than ${catalog.limits.maxDataChars} characters.`,
            "Keep only what the interface shows.",
          ),
        );
        return state;
      }
      return { ...state, data };
    }
    case "move": {
      const from = parsePointer(raw.from);
      const to = parsePointer(raw.path);
      if (from === undefined || to === undefined) {
        errors.push(
          genError(
            "invalid-binding",
            `${at}.${from === undefined ? "from" : "path"}`,
            "from and path are JSON Pointers into data.",
            'Give pointers such as "/items/3" and "/items/0".',
          ),
        );
        return state;
      }
      const value = getAt(state.data, from);
      if (value === undefined) {
        errors.push(opError(`${at}.from`, "Nothing is at from.", "Move a value that exists."));
        return state;
      }
      if (to.length > from.length && from.every((segment, index) => to[index] === segment)) {
        errors.push(
          opError(`${at}.path`, "A value cannot move into itself.", "Move it elsewhere."),
        );
        return state;
      }
      const removed = setAt(state.data, from, undefined);
      const parentPath = to.slice(0, -1);
      const parent = getAt(removed, parentPath);
      const last = to[to.length - 1] as string;
      let data: JsonObject;
      if (Array.isArray(parent) && /^(\d+|-)$/.test(last)) {
        const index = last === "-" ? parent.length : Number(last);
        if (index > parent.length) {
          errors.push(
            opError(
              `${at}.path`,
              "The index is past the end of the list.",
              `Give at most ${parent.length}, or "-".`,
            ),
          );
          return state;
        }
        data = setAt(removed, parentPath, [
          ...parent.slice(0, index),
          value,
          ...parent.slice(index),
        ]);
      } else {
        data = setAt(removed, to, value);
      }
      return { ...state, data };
    }
    case "field": {
      const node = target();
      if (node === undefined) return state;
      const fields = fieldsOf(catalog);
      if (typeof raw.field !== "string" || !(fields as readonly string[]).includes(raw.field)) {
        errors.push(
          opError(
            `${at}.field`,
            `${JSON.stringify(raw.field)?.slice(0, 40)} is not a field this operation sets.`,
            `Use one of: ${fields.join(", ")}; props with set, bindings with bind, handlers with on.`,
            node.id,
          ),
        );
        return state;
      }
      if (!hasOwn(raw, "value")) return state;
      return revalidate(node, (draft) => {
        if (raw.value === null) delete draft[raw.field as string];
        else defineOwn(draft, raw.field as string, raw.value);
      });
    }
    case "root": {
      if (!isValidId(raw.id)) {
        errors.push(
          opError(`${at}.id`, "root is a node id.", "Give the id of the outermost node."),
        );
        return state;
      }
      return { ...state, root: raw.id };
    }
    case "bind": {
      const node = target();
      if (node === undefined || typeof raw.prop !== "string") return state;
      return revalidate(node, (draft) => {
        const bind = draft.bind as Record<string, unknown>;
        if (raw.path === null) delete bind[raw.prop as string];
        else defineOwn(bind, raw.prop as string, raw.path);
      });
    }
    case "on": {
      const node = target();
      if (node === undefined || typeof raw.event !== "string") return state;
      return revalidate(node, (draft) => {
        const on = draft.on as Record<string, unknown>;
        if (raw.action === null) delete on[raw.event as string];
        else {
          defineOwn(
            on,
            raw.event as string,
            raw.params === undefined
              ? { action: raw.action }
              : { action: raw.action, params: raw.params },
          );
        }
      });
    }
  }
  return state;
}

export interface PatchStreamOptions {
  /** The document the patches apply to. @default an empty one */
  readonly initial?: GenDocumentInput;
  /**
   * The format version the operations are written in, when it is not the initial document's. A
   * newer minor version's unknown operations and fields are ignored with a warning.
   */
  readonly version?: GenDocumentInput["version"];
}

export interface GenPatchStream extends GenStream {
  /** Applies an operation already parsed (an SDK that hands tool arguments as objects). */
  apply(op: unknown): GenTree;
}

/** Reads patch operations, one JSON object per line, as text in chunks. */
export function createPatchStream(
  catalog: Catalog,
  options: PatchStreamOptions = {},
): GenPatchStream {
  const events = emitter();
  const errors: GenError[] = [];
  let state: PatchState = { root: undefined, nodes: new Map(), data: {} };
  let locale: string | undefined;
  let minor = GENUI_MINOR_VERSION;
  if (options.initial !== undefined) {
    const initial = createDocumentStream(catalog);
    initial.push(JSON.stringify(options.initial));
    const tree = initial.end();
    errors.push(...tree.errors);
    // As written: what fills a slot is among its node's children, where the tree is built from.
    const nodes = new Map(
      [...tree.nodes].map(([id, node]) => {
        const fillers = Object.values(node.slots).flat();
        return fillers.length === 0 || typeof node.children === "string"
          ? [id, node]
          : [id, { ...node, children: [...node.children, ...fillers], slots: {} }];
      }),
    );
    state = { root: tree.root, nodes, data: tree.data };
    locale = tree.locale;
    minor = tree.minor ?? minor;
  }
  const declared = parseVersion(options.version);
  if (declared !== undefined && declared.major === GENUI_VERSION) minor = declared.minor;
  const lenient = minor > GENUI_MINOR_VERSION;
  let buffer = "";
  let read = 0;
  let count = 0;
  let ended = false;
  let tree: GenTree = EMPTY;

  const line = (text: string) => {
    const trimmed = text.trim();
    if (trimmed === "" || trimmed.startsWith("```")) return;
    const at = `ops.${count++}`;
    let op: unknown;
    try {
      op = JSON.parse(trimmed);
    } catch {
      errors.push(
        genError("invalid-json", at, "The line is not JSON.", "Write one JSON object per line."),
      );
      return;
    }
    state = applyOp(state, op, catalog, at, errors, { lenient });
  };

  const snapshot = (): GenTree => {
    let view = state;
    if (!ended && buffer.trim() !== "") {
      const parser = new PartialJson();
      parser.push(buffer);
      const raw = parser.root;
      const open = parser.openString();
      // Only an op that shows something while written is applied tentatively: add, set, text,
      // append. The others wait for their line to end.
      if (
        isPlainObject(raw) &&
        (raw.op === "add" || raw.op === "set" || raw.op === "text" || raw.op === "append") &&
        !(open?.container === raw && open.key === "op")
      ) {
        let draft: Record<string, unknown> = raw;
        let incomplete: Incomplete = {};
        let streaming = true;
        let usable = true;
        if (raw.op === "add") {
          if (!isPlainObject(raw.node)) usable = false;
          else {
            const node = viewOf(raw.node, parser);
            if (node.hold) usable = false;
            draft = { ...raw, node: node.view };
            incomplete = node.incomplete;
            streaming = parser.isOpen(raw.node);
            if (open?.container === raw && open.key === "parent") delete draft.parent;
          }
        } else if (open?.container === raw && open.key === "value") {
          incomplete = { props: new Set([String(raw.prop)]) };
        } else if (open?.container === raw && open.key !== "text") {
          usable = false;
        }
        if (usable && (raw.op === "add" || hasOwn(raw, "text") || hasOwn(raw, "value"))) {
          view = applyOp(state, draft, catalog, `ops.${count}`, [], {
            incomplete,
            streaming,
            lenient,
          });
        }
      }
    }
    const built = buildTree(view.nodes, view.root, catalog, !ended);
    return {
      root: view.root,
      nodes: built.nodes,
      data: view.data,
      status: ended ? "complete" : "streaming",
      errors: [...errors, ...built.errors],
      ...(locale === undefined ? {} : { locale }),
      minor,
    };
  };

  const stream: GenPatchStream = {
    push(chunk) {
      if (ended) return tree;
      if (read + chunk.length > catalog.limits.maxDocumentChars) {
        errors.push(
          genError(
            "document-too-large",
            "",
            "The patch stream is too long; the rest is ignored.",
            "Send fewer operations.",
          ),
        );
        ended = true;
        tree = snapshot();
        events.emit();
        return tree;
      }
      read += chunk.length;
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const text of lines) line(text);
      tree = snapshot();
      events.emit();
      return tree;
    },
    apply(op) {
      if (ended) return tree;
      state = applyOp(state, op, catalog, `ops.${count++}`, errors, { lenient });
      tree = snapshot();
      events.emit();
      return tree;
    },
    end() {
      if (ended) return tree;
      line(buffer);
      buffer = "";
      ended = true;
      tree = snapshot();
      events.emit();
      return tree;
    },
    getSnapshot: () => tree,
    subscribe: events.subscribe,
  };
  tree = snapshot();
  return stream;
}
