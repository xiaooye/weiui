/*
 * The generative UI document: what a model emits and a renderer shows. Framework-neutral data,
 * JSON only. A flat table of nodes addressed by id rather than a nested tree: a stream can add and
 * patch nodes in any order, and a model that has not closed its brackets yet still shows progress.
 */

import type { GenLayout } from "./layout/rules";

/** Any JSON value. */
export type JsonValue = string | number | boolean | null | JsonValue[] | JsonObject;
export interface JsonObject {
  [key: string]: JsonValue;
}

/**
 * The major version of the format this package reads and writes. A document of another major
 * version is refused with `unsupported-version`: its meaning may differ.
 */
export const GENUI_VERSION = 1;
/**
 * The newest minor version this package knows. A document of a newer minor version is read: what
 * it adds that this package does not know (a field, an operation, an expression operator) is
 * ignored with an `unknown-field` warning, since a minor version only ever adds.
 */
export const GENUI_MINOR_VERSION = 2;
/** `"major.minor"`: what `canonicalize` writes. */
export const GENUI_FORMAT = `${GENUI_VERSION}.${GENUI_MINOR_VERSION}`;

/** A document's `version`: the major alone (`1`), or `"major.minor"` (`"1.1"`). */
export type GenVersion = typeof GENUI_VERSION | `${typeof GENUI_VERSION}.${number}`;

/** What a user does to a node that a host may answer with an action. */
export type GenEvent = "press" | "change" | "submit" | "more" | "dismiss" | "escape";

/** The events, in the order schemas and descriptions list them. */
export const GEN_EVENTS: readonly GenEvent[] = ["press", "change", "submit"];
/** What a view may answer besides: a list's end came near; something was closed; Escape in a field. */
export const VIEW_EVENTS: readonly GenEvent[] = [...GEN_EVENTS, "more", "dismiss", "escape"];

/** The sizes of a room, small to large (Core's `ROOM_SIZES`). */
export const ROOM_SIZE_NAMES = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl"] as const;
export type RoomSize = (typeof ROOM_SIZE_NAMES)[number];

/** Props by the size of the room: each from its size up, over the smaller ones. */
export type GenAt = Readonly<Partial<Record<RoomSize, Readonly<Record<string, JsonValue>>>>>;

/** Shown only from, or only below, a size of the room. */
export interface GenShow {
  readonly from?: RoomSize;
  readonly until?: RoomSize;
}

/** How a node comes, goes and moves: Core's motion words, no free durations or curves. */
export interface GenMotion {
  readonly preset?: "fade" | "slide" | "scale" | "collapse";
  readonly direction?: "inline-start" | "inline-end" | "block-start" | "block-end";
  readonly speed?: "instant" | "fast" | "base" | "slow" | "entrance";
  readonly easing?: "standard" | "emphasized" | "decelerated" | "accelerated";
  /** Also when it is first shown, not only when `when` or a list brings it later. */
  readonly appear?: boolean;
  /** With `each`: milliseconds between one item and the next, 0–80, for the first items only. */
  readonly stagger?: number;
  /** On a Stack, Grid or List: its children glide to their places when their order changes. */
  readonly shift?: boolean;
}

/**
 * An expression: data that computes a value, never code. A string, number, boolean or `null` is
 * itself; a list computes each item; `{ "ref": pointer }` reads data; `{ "op": name, "args": [...],
 * "options": {...} }` applies one of a fixed set of pure operators; `{ "literal": value }` is a
 * value as written, a list or object included. See `expr.ts` and `EXPRESSION_OPS`.
 */
export type GenExpr =
  | string
  | number
  | boolean
  | null
  | GenExpr[]
  | { ref: string }
  | { op: string; args?: GenExpr[]; options?: JsonObject }
  | { literal: JsonValue };

/** What a prop is bound to: a data reference (it writes back if the prop is state), or an expression. */
export type GenBinding = string | Exclude<GenExpr, string | number | boolean | null | GenExpr[]>;

/** A node's answer to an event: a named action the host declared, with its parameters. */
export interface GenHandler {
  readonly action: string;
  /**
   * The parameters. A value may be an expression (`{ "ref": "0/id" }` for the item a repeated
   * node shows); any other object or list is literal, its values read the same way.
   */
  readonly params?: JsonObject;
}

/** Repeats a node once per item of a list in `data`. */
export interface GenRepeat {
  /** Where the list is: a data reference (`/orders`, or `0/lines` in an outer repeat). */
  readonly in: string;
  /** A name for the item, so nested nodes can read it as `$name/…`. */
  readonly as?: string;
  /**
   * What identifies an item, as a JSON Pointer into it (`/id`); `""` is the item itself. With a key
   * an item keeps its rendered state and the user's edits when the list changes; without one the
   * position is the key.
   */
  readonly key?: string;
  /** The id of a node shown once, in the repeated node's place, when no item is shown. */
  readonly empty?: string;
}

/** How a node's changes are spoken: `polite` waits for a pause, `assertive` interrupts. */
export type GenLive = "polite" | "assertive";

/** One node as written on the wire. */
export interface GenNodeInput {
  /** Unique in the document: a letter, then letters, digits, `_` or `-`; at most 64. */
  id: string;
  /** A catalog name: a component (`Card`) or one of its parts (`Card.header`). */
  component: string;
  props?: Record<string, JsonValue>;
  /** The ids of its child nodes, in order, or its text. */
  children?: string[] | string;
  /** Which of its parent's named slots it fills (`action` of an `EmptyState`), if any. */
  slot?: string;
  /**
   * Props read from `data` or computed: prop name → a data reference (`/form/email`), which a state
   * prop also writes back to, or an expression.
   */
  bind?: Record<string, GenBinding>;
  on?: Partial<Record<GenEvent, GenHandler>>;
  /** Shown only while this expression is true (truthy). */
  when?: GenBinding;
  /** Repeated once per item of a list. */
  each?: GenRepeat;
  /** While true (truthy), a loading placeholder stands in its place. */
  loading?: GenBinding;
  /** While a non-empty text (or `true`), this error stands in its place. */
  error?: GenBinding;
  /** Its changes are spoken, at this politeness. */
  live?: GenLive;
  /** Its box: size, alignment, placement. Only in a catalog with `layout: true`. */
  layout?: GenLayout;
  /** Props by the size of the room, for a component that takes `at`. As `layout`. */
  at?: GenAt;
  /** Shown only from, or only below, a size. As `layout`. */
  show?: GenShow;
  /** How it comes, goes and moves. Only in a catalog with `motion: true`. */
  motion?: GenMotion;
}

/** A whole document as written on the wire. */
export interface GenDocumentInput {
  version: GenVersion;
  /** The id of the node everything else sits in. */
  root: string;
  nodes: GenNodeInput[];
  /** Values the nodes bind to: form values, open/closed, anything a host sends back as context. */
  data?: JsonObject;
  /** The language numbers, dates and plurals are formatted in (BCP 47: `en`, `de-CH`). */
  locale?: string;
}

/** A node after validation: only catalog components, known props of the right types, safe URLs. */
export interface GenNode {
  readonly id: string;
  readonly component: string;
  readonly props: Readonly<Record<string, JsonValue>>;
  /** Child ids (slot fillers aside, see `slots`) or text. */
  readonly children: readonly string[] | string;
  /** Slot name → the ids of the children that fill it. */
  readonly slots: Readonly<Record<string, readonly string[]>>;
  readonly slot?: string;
  readonly bind: Readonly<Record<string, GenBinding>>;
  readonly on: Readonly<Partial<Record<GenEvent, GenHandler>>>;
  readonly when?: GenBinding;
  readonly each?: GenRepeat;
  readonly loading?: GenBinding;
  readonly error?: GenBinding;
  readonly live?: GenLive;
  readonly layout?: GenLayout;
  readonly at?: GenAt;
  readonly show?: GenShow;
  readonly motion?: GenMotion;
  /** Whether the node is still arriving: its text or props may grow, children may follow. */
  readonly streaming: boolean;
}

/**
 * A validated document, or the valid part of one still streaming: every node reachable from
 * `root`, nothing else. A node that has not changed is the same object in the next tree.
 */
export interface GenTree {
  readonly root: string | undefined;
  readonly nodes: ReadonlyMap<string, GenNode>;
  readonly data: JsonObject;
  readonly status: "streaming" | "complete";
  readonly errors: readonly GenError[];
  /** The document's language, when it named a valid one. */
  readonly locale?: string;
  /** The minor version the document declared (`0` for a bare `1`). */
  readonly minor?: number;
}

export type GenErrorCode =
  | "invalid-json"
  | "invalid-document"
  | "invalid-id"
  | "duplicate-id"
  | "unknown-component"
  | "unknown-prop"
  | "invalid-prop"
  | "missing-prop"
  | "invalid-children"
  | "disallowed-child"
  | "unknown-slot"
  | "dangling-child"
  | "multiple-parents"
  | "cycle"
  | "missing-root"
  | "unreachable"
  | "too-many-nodes"
  | "too-many-children"
  | "too-deep"
  | "too-long"
  | "document-too-large"
  | "unsafe-key"
  | "unsafe-url"
  | "invalid-binding"
  | "invalid-event"
  | "unknown-action"
  | "invalid-params"
  | "invalid-data"
  | "invalid-op"
  | "invalid-expression"
  | "invalid-repeat"
  | "too-many-items"
  | "unsupported-version"
  | "unknown-field"
  | "invalid-layout"
  | "invalid-motion"
  | "unknown-block";

/**
 * One problem with a document or a patch, phrased for the model that wrote it: where, what, and
 * what to write instead. `path` is dotted: `nodes.save.props.variant`, `ops.3.value`, `data.form`.
 */
export interface GenError {
  readonly code: GenErrorCode;
  readonly path: string;
  readonly message: string;
  readonly hint: string;
  readonly nodeId?: string;
  /** A warning is reported and changes nothing (an unreachable node); an error drops something. */
  readonly severity: "error" | "warning";
}

/** How much a document may hold. Every limit applies to streams and patches too. */
export interface GenLimits {
  readonly maxNodes: number;
  readonly maxDepth: number;
  readonly maxChildren: number;
  /** Any string prop or data string, in UTF-16 units. */
  readonly maxStringLength: number;
  /** A node's text. */
  readonly maxTextLength: number;
  /** `data`, serialized. */
  readonly maxDataChars: number;
  /** The text a stream accepts before it stops reading. */
  readonly maxDocumentChars: number;
  /** Items one repeated node shows; the rest are left out with a `too-many-items` warning. */
  readonly maxItems: number;
  /**
   * Nodes shown in all, repeats expanded: a repeat stops adding items once the interface holds
   * this many, so nested repeats cannot multiply past it.
   */
  readonly maxRenderedNodes: number;
  /** Repeats nested in one another. */
  readonly maxRepeatDepth: number;
  /** Operators, references and values in one expression. */
  readonly maxExpressionSize: number;
}

export const DEFAULT_LIMITS: GenLimits = {
  maxNodes: 500,
  maxDepth: 24,
  maxChildren: 200,
  maxStringLength: 2000,
  maxTextLength: 10_000,
  maxDataChars: 65_536,
  maxDocumentChars: 1_000_000,
  maxItems: 200,
  maxRenderedNodes: 2000,
  maxRepeatDepth: 3,
  maxExpressionSize: 64,
};

/** A node's fields, in the order a model writes them and `canonicalize` keeps them. */
export const NODE_FIELDS = [
  "id",
  "component",
  "slot",
  "when",
  "each",
  "props",
  "bind",
  "on",
  "loading",
  "error",
  "live",
  "children",
] as const;

/** A document's fields. */
export const DOCUMENT_FIELDS = ["version", "locale", "root", "nodes", "data"] as const;

/** The id rule: a letter first, so no id can be `__proto__`, `constructor` or a number. */
export const ID_PATTERN = "^[A-Za-z][A-Za-z0-9_-]{0,63}$";
const ID = new RegExp(ID_PATTERN);

/** Keys that reach an object's prototype when assigned: never a key, id or path segment here. */
export const UNSAFE_KEYS: ReadonlySet<string> = new Set(["__proto__", "constructor", "prototype"]);

/** A document's `version` read as major and minor, or `undefined` when it is no version at all. */
export function parseVersion(value: unknown): { major: number; minor: number } | undefined {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 && value < 1000
      ? { major: value, minor: 0 }
      : undefined;
  }
  if (typeof value !== "string") return undefined;
  const match = /^(0|[1-9][0-9]{0,2})(?:\.(0|[1-9][0-9]{0,3}))?$/.exec(value);
  if (match === null) return undefined;
  return { major: Number(match[1]), minor: Number(match[2] ?? 0) };
}

export function isValidId(value: unknown): value is string {
  return typeof value === "string" && ID.test(value) && !UNSAFE_KEYS.has(value);
}

export function genError(
  code: GenErrorCode,
  path: string,
  message: string,
  hint: string,
  nodeId?: string,
  severity: "error" | "warning" = "error",
): GenError {
  return nodeId === undefined
    ? { code, path, message, hint, severity }
    : { code, path, message, hint, nodeId, severity };
}
