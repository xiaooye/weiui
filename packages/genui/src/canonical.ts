/*
 * One spelling for every document that means the same: `canonicalize` validates (tolerantly),
 * orders the nodes depth first from the root (a repeat's empty node right after the repeat),
 * leaves out every empty field, and writes JSON with object keys sorted by UTF-16 code units and
 * numbers as JavaScript writes them (RFC 8785, the JSON Canonicalization Scheme). Two documents
 * that canonicalize alike render alike; the output is stable across versions of this package of
 * the same format version, so it can be hashed, cached, diffed and stored.
 */

import type { Catalog } from "./catalog/catalog";
import {
  GENUI_FORMAT,
  type GenDocumentInput,
  type GenNode,
  type GenNodeInput,
  type GenTree,
  type JsonObject,
  type JsonValue,
} from "./format";
import { defineOwn, isPlainObject } from "./json";
import { validateDocument } from "./validate";

function isTree(input: unknown): input is GenTree {
  return isPlainObject(input) && input.nodes instanceof Map;
}

/** A document or a tree, as a tree: a document is validated tolerantly (what is wrong dropped). */
export function treeOf(input: unknown, catalog: Catalog): GenTree | undefined {
  return isTree(input) ? input : validateDocument(input, catalog).tree;
}

function nodeInput(node: GenNode): GenNodeInput {
  const out: Record<string, JsonValue> = { id: node.id, component: node.component };
  if (node.slot !== undefined) out.slot = node.slot;
  if (node.when !== undefined) out.when = node.when as JsonValue;
  if (node.each !== undefined) out.each = { ...node.each };
  if (Object.keys(node.props).length > 0) out.props = { ...node.props };
  if (Object.keys(node.bind).length > 0) out.bind = { ...node.bind } as JsonObject;
  if (Object.keys(node.on).length > 0) out.on = JSON.parse(JSON.stringify(node.on)) as JsonObject;
  if (node.loading !== undefined) out.loading = node.loading as JsonValue;
  if (node.error !== undefined) out.error = node.error as JsonValue;
  if (node.live !== undefined) out.live = node.live;
  if (node.layout !== undefined) out.layout = JSON.parse(JSON.stringify(node.layout)) as JsonObject;
  for (const field of ["at", "show", "motion"] as const) {
    if (node[field] !== undefined)
      out[field] = JSON.parse(JSON.stringify(node[field])) as JsonObject;
  }
  const children =
    typeof node.children === "string"
      ? node.children
      : [
          ...node.children,
          ...Object.keys(node.slots)
            .sort()
            .flatMap((slot) => node.slots[slot] ?? []),
        ];
  if (children.length > 0) out.children = children;
  return out as unknown as GenNodeInput;
}

/**
 * A tree back as a document: its nodes depth first from the root, a repeat's empty node right
 * after the repeat, slot fillers after a node's other children (by slot name); nodes the root
 * does not reach are left out.
 */
export function toDocument(tree: GenTree): GenDocumentInput {
  const nodes: GenNodeInput[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    const node = tree.nodes.get(id);
    if (node === undefined || seen.has(id)) return;
    seen.add(id);
    const input = nodeInput(node);
    nodes.push(input);
    if (Array.isArray(input.children)) {
      for (const child of input.children) {
        visit(child);
        const empty = tree.nodes.get(child)?.each?.empty;
        if (empty !== undefined) visit(empty);
      }
    }
  };
  if (tree.root !== undefined) visit(tree.root);
  return {
    version: GENUI_FORMAT,
    ...(tree.locale === undefined ? {} : { locale: tree.locale }),
    root: tree.root ?? "",
    nodes,
    ...(Object.keys(tree.data).length > 0 ? { data: tree.data } : {}),
  };
}

/** JSON with sorted keys and no space (RFC 8785), or indented by two spaces when `pretty`. */
export function canonicalJson(value: unknown, pretty = false): string {
  const write = (item: unknown, indent: string): string => {
    if (item === null || typeof item !== "object") {
      // Numbers as ECMAScript writes them, which is RFC 8785's form; -0 is 0.
      return typeof item === "number" && !Number.isFinite(item)
        ? "null"
        : JSON.stringify(item ?? null);
    }
    const inner = pretty ? `${indent}  ` : "";
    const open = pretty ? `\n${inner}` : "";
    const close = pretty ? `\n${indent}` : "";
    const separator = pretty ? `,\n${inner}` : ",";
    if (Array.isArray(item)) {
      if (item.length === 0) return "[]";
      return `[${open}${item.map((entry) => write(entry, inner)).join(separator)}${close}]`;
    }
    const keys = Object.keys(item)
      .filter((key) => (item as Record<string, unknown>)[key] !== undefined)
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (keys.length === 0) return "{}";
    const colon = pretty ? ": " : ":";
    return `{${open}${keys
      .map(
        (key) =>
          `${JSON.stringify(key)}${colon}${write((item as Record<string, unknown>)[key], inner)}`,
      )
      .join(separator)}${close}}`;
  };
  return write(value, "");
}

export interface CanonicalizeOptions {
  /** Indent by two spaces, for people to read; the default is the compact canonical form. */
  readonly pretty?: boolean;
}

/**
 * The canonical text of a document (or a tree): validated tolerantly, so what is wrong is gone,
 * then written in one order and one spelling. `undefined` only when nothing of it can be read
 * (not an object, or another major version).
 */
export function canonicalize(
  input: unknown,
  catalog: Catalog,
  options: CanonicalizeOptions = {},
): string | undefined {
  const tree = treeOf(input, catalog);
  if (tree === undefined) return undefined;
  const document = toDocument(tree);
  const plain: JsonObject = {};
  for (const [key, value] of Object.entries(document)) defineOwn(plain, key, value);
  return canonicalJson(plain, options.pretty === true);
}
