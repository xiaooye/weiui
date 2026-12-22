import type { Catalog } from "../catalog/catalog";
import {
  DEFAULT_LIMITS,
  GENUI_MINOR_VERSION,
  type GenDocumentInput,
  type GenNodeInput,
  type GenTree,
  isValidId,
  type JsonObject,
  type JsonValue,
} from "../format";
import { itemScope, readList } from "../instances";
import { isPlainObject, jsonEqual } from "../json";
import { LAYOUT_KEYS } from "../layout/rules";
import { keyOf, type Scope } from "../refs";
import { validateDocument } from "../validate";
import {
  copyJson,
  type ExchangeIssue,
  type ExchangeResult,
  type Projection,
  type ProjectionNode,
  readProjection,
  reject,
  reviewProposal,
  targets,
} from "./projection";

/** Resolved by the host, never read from the edited file. Only grant fields that are safe to share. */
export interface ExchangePolicy {
  scope: string;
  revision: string;
  catalog: string;
  catalogRevision: string;
  rules: Catalog;
  /** Empty by default. Use children, props.<key>, layout.<key>, or remove on a static node once empty. */
  editable?: Readonly<Record<string, readonly string[]>>;
  /** Optional finite values for editable properties, by node ID and full field path. */
  choices?: Readonly<
    Record<string, Readonly<Record<string, readonly (string | number | boolean)[]>>>
  >;
  /** Replace a registered view and its descendants with a single inert reference. */
  protectedNodes?: readonly string[];
  /** UI version from the host installation, when known. */
  packageVersion?: string;
  /** Insertable components that can receive nested inserts. */
  containers?: string[];
  /** Component name to the list of public prop names on a newly inserted node. */
  insertable?: Record<string, string[]>;
  /** Verified static mappings. The host must still run the compiler on the final design. */
  mappings?: Readonly<Record<string, readonly string[]>>;
}

export type ExchangeSave =
  | { ok: false; issues: ExchangeIssue[] }
  | {
      ok: true;
      file: JsonObject;
      projection: Projection;
      issues: ExchangeIssue[];
      changed: string[];
    };

function checkKeys(tree: GenTree, limits: Catalog["limits"]): ExchangeIssue | undefined {
  let count = 0;
  const visit = (id: string, scope?: Scope): ExchangeIssue | undefined => {
    const node = tree.nodes.get(id);
    if (!node) return;
    const problem = (message: string): ExchangeIssue => ({
      code: "unstable-list",
      node: id,
      path: `nodes.${id}.each`,
      message,
      hint: "Use a bounded snapshot and give each row a distinct, stable key.",
    });
    const descend = (current?: Scope): ExchangeIssue | undefined => {
      if (++count > limits.maxRenderedNodes)
        return problem("The expanded document exceeds its limit.");
      const children = typeof node.children === "string" ? [] : node.children;
      for (const child of [...children, ...Object.values(node.slots).flat()]) {
        const error = visit(child, current);
        if (error) return error;
      }
    };
    if (!node.each) return descend(scope);
    const list = readList(node, scope, { data: tree.data, locale: tree.locale ?? "en" });
    if (!list.keyPointer) return problem("A saved repeat needs an explicit key.");
    if (!list.items || list.items.length > limits.maxItems)
      return problem("The collection is absent or too large.");
    const seen = new Set<string>();
    for (const item of list.items) {
      const key = keyOf(item, list.keyPointer);
      if (key === undefined || (key.startsWith("s:") && !key.slice(2).trim()) || seen.has(key))
        return problem("A row key is missing, empty or duplicated.");
      seen.add(key);
      const error = descend(itemScope(node, key, list.keyPointer, scope));
      if (error) return error;
    }
    if (node.each.empty) return visit(node.each.empty, scope);
  };
  return tree.root ? visit(tree.root) : undefined;
}

const dynamic = (node: GenNodeInput) =>
  ["bind", "on", "each", "when", "loading", "error", "live"].some((key) =>
    Object.hasOwn(node, key),
  );
function fields(node: GenNodeInput, policy: ExchangePolicy): string[] {
  const entry = policy.rules.components.get(node.component);
  const permitted =
    (policy.editable && Object.hasOwn(policy.editable, node.id)
      ? policy.editable[node.id]
      : undefined) ?? [];
  return permitted.filter((path) => {
    if (path === "children") return typeof node.children !== "string" && !node.bind?.children;
    if (path === "remove") return !dynamic(node) && !node.slot && typeof node.children !== "string";
    const [group, key, extra] = path.split(".");
    if (!isValidId(key) || extra !== undefined) return false;
    if (group === "layout") return policy.rules.layout && LAYOUT_KEYS.some((k) => k === key);
    return (
      group === "props" &&
      !!entry &&
      Object.hasOwn(entry.props, key) &&
      !Object.hasOwn(node.bind ?? {}, key)
    );
  });
}

function expose(
  node: GenNodeInput,
  policy: ExchangePolicy,
  protectedIds: Set<string>,
): ProjectionNode {
  const { id, component, slot } = node;
  if (protectedIds.has(id))
    return { id, component: "ProtectedView", locked: true, editable: [], targets: [] };
  const editable = fields(node, policy);
  const result: ProjectionNode = { id, component, editable, locked: !editable.length };
  const choices =
    policy.choices && Object.hasOwn(policy.choices, id) ? policy.choices[id] : undefined;
  if (slot) result.slot = slot;
  if (Array.isArray(node.children)) result.children = [...node.children];
  for (const path of editable) {
    const [group, key] = path.split(".");
    if (!key || (group !== "props" && group !== "layout")) continue;
    if (choices && Object.hasOwn(choices, path)) {
      result.choices ??= {};
      result.choices[path] = [...(choices[path] ?? [])];
    }
    const record = node[group] as Record<string, JsonValue> | undefined;
    if (record && Object.hasOwn(record, key)) {
      result[group] ??= {};
      result[group][key] = record[key] as JsonValue;
    }
  }
  // Bound values, actions, arbitrary text, and private subtrees are not a static code export.
  result.targets = dynamic(node)
    ? []
    : targets.filter(
        (target) =>
          policy.mappings &&
          Object.hasOwn(policy.mappings, component) &&
          policy.mappings[component]?.includes(target) &&
          (target === "react" || policy.rules.components.get(component)?.status !== "ecosystem"),
      );
  return result;
}

function inspect(file: JsonObject, policy: ExchangePolicy): ExchangeResult {
  const wrapped = file.format === "weiui-composer";
  if (wrapped && (file.version !== 1 || typeof file.name !== "string" || !file.name.trim()))
    return reject(
      "unsupported-design",
      "version",
      "Expected a named Composer v1 file.",
      "Keep the original and migrate the wrapper first.",
    );
  const document = wrapped ? file.document : file;
  if (!isPlainObject(document) || !isValidId(document.root) || !Array.isArray(document.nodes))
    return reject(
      "invalid-design",
      "root",
      "Missing document root or nodes.",
      "Choose a complete GenUI document or a Composer v1 file.",
    );
  const result = validateDocument(document, policy.rules, { mode: "strict" });
  if (!result.ok || !result.tree || result.errors.length)
    return {
      ok: false,
      issues: result.errors.map((e) => ({
        code: e.code,
        path: e.path,
        message: e.message,
        hint: e.hint,
        node: e.nodeId,
      })),
    };
  if ((result.tree.minor ?? 0) > GENUI_MINOR_VERSION)
    return reject(
      "unsupported-version",
      "version",
      "This document is newer than this editor.",
      "Keep the original and upgrade the reader.",
    );
  const unstable = checkKeys(result.tree, policy.rules.limits);
  if (unstable) return { ok: false, issues: [unstable] };
  const protectedIds = new Set(policy.protectedNodes);
  const raw = new Map((document.nodes as unknown as GenNodeInput[]).map((node) => [node.id, node]));
  const nodes: ProjectionNode[] = [];
  const visit = (id: string) => {
    const node = raw.get(id);
    if (!node) return;
    const exposed = expose(node, policy, protectedIds);
    nodes.push(exposed);
    for (const child of exposed.children ?? []) visit(child);
  };
  visit(document.root);
  const { catalog, catalogRevision, revision, scope, insertable, containers, packageVersion } =
    policy;
  for (const [name, props] of Object.entries(insertable ?? {})) {
    const entry = policy.rules.components.get(name);
    if (!entry || !Array.isArray(props) || !props.every((key) => Object.hasOwn(entry.props, key)))
      return reject(
        "invalid-grant",
        "insertable",
        "Unknown insertion component or prop.",
        "Align the grant with this catalog.",
      );
  }
  return readProjection({
    format: "weiui-projection",
    version: 1,
    catalog,
    catalogRevision,
    revision,
    scope,
    source: {
      formatVersion: document.version,
      ...(wrapped ? { designVersion: 1 } : {}),
      ...(packageVersion !== undefined ? { packageVersion } : {}),
    },
    ...(containers ? { containers } : {}),
    root: document.root,
    nodes,
    ...(insertable ? { insertable } : {}),
  });
}

const notJson = () =>
  reject(
    "invalid-design",
    "file",
    `Expected JSON within ${DEFAULT_LIMITS.maxDocumentChars} characters.`,
    "Send a smaller, complete design.",
  );

/** Call on the trusted side. Only the successful projection is intended for the editor. */
export function projectDesign(input: unknown, policy: ExchangePolicy): ExchangeResult {
  const file = copyJson(input);
  return isPlainObject(file) ? inspect(file as JsonObject, policy) : notJson();
}

/** Recompute grants from the current host revision and replay the selected proposal on a copy.
 * The caller owns the final compare-and-swap and any external reference checks. */
export function applyProposal(
  input: unknown,
  policy: ExchangePolicy,
  proposal: unknown,
): ExchangeSave {
  const file = copyJson(input);
  if (!isPlainObject(file)) return { ok: false, issues: notJson().issues };
  const base = inspect(file as JsonObject, policy);
  if (!base.ok) return base;
  const reviewed = reviewProposal(base.projection, proposal);
  if (!reviewed.ok) return reviewed;
  const wrapped = file.format === "weiui-composer";
  const document = (wrapped ? file.document : file) as GenDocumentInput;
  const before = new Map(base.projection.nodes.map((node) => [node.id, node]));
  const after = new Map(reviewed.projection.nodes.map((node) => [node.id, node]));
  const original = new Set(document.nodes.map((node) => node.id));
  const changed: string[] = [];
  document.nodes = document.nodes.filter((node) => {
    const prior = before.get(node.id);
    if (!prior) return true;
    const next = after.get(node.id);
    if (!next) {
      changed.push(node.id);
      return false;
    }
    if (jsonEqual(prior, next)) return true;
    let modified = !jsonEqual(prior.children ?? [], next.children ?? []);
    if (modified) node.children = next.children ?? [];
    for (const path of prior.editable) {
      const [group, key] = path.split(".");
      if (!key || (group !== "props" && group !== "layout")) continue;
      if (jsonEqual(prior[group]?.[key], next[group]?.[key])) continue;
      modified = true;
      node[group] ??= {};
      const fields = node[group] as Record<string, JsonValue>;
      if (Object.hasOwn(next[group] ?? {}, key)) fields[key] = next[group]?.[key] as JsonValue;
      else delete fields[key];
    }
    if (modified) changed.push(node.id);
    return true;
  });
  for (const node of after.values()) {
    if (before.has(node.id)) continue;
    if (original.has(node.id))
      return {
        ok: false,
        issues: reject(
          "duplicate-id",
          "id",
          "The ID is reserved.",
          "Choose a new node ID.",
          node.id,
        ).issues,
      };
    document.nodes.push({
      id: node.id,
      component: node.component,
      ...(node.props ? { props: node.props } : {}),
      ...(node.children ? { children: node.children } : {}),
    });
    changed.push(node.id);
  }
  if (wrapped && changed.length) delete file.diagnostics;
  const reopened = projectDesign(file, policy);
  if (!reopened.ok) return reopened;
  return { ...reopened, file: file as JsonObject, changed };
}
