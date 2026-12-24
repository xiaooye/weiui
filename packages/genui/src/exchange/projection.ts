import {
  DEFAULT_LIMITS,
  GENUI_MINOR_VERSION,
  GENUI_VERSION,
  isValidId,
  type JsonValue,
  parseVersion,
  UNSAFE_KEYS,
} from "../format";
import { isPlainObject } from "../json";

interface Identity {
  version: 1;
  /** Public, opaque identifiers. The host rotates scope on any grant or principal change. */
  scope: string;
  revision: string;
  catalog: string;
  catalogRevision: string;
}
export interface ProjectionNode {
  id: string;
  component: string;
  children?: string[];
  slot?: string;
  props?: Record<string, JsonValue>;
  layout?: Record<string, JsonValue>;
  editable: string[];
  /** Closed sets for explicit values on granted paths. Clearing restores host defaults. */
  choices?: Record<string, (string | number | boolean)[]>;
  locked?: boolean;
  /** Static renderer mappings reported by the host, not a promise of successful export. */
  targets?: string[];
}
export interface Projection extends Identity {
  format: "weiui-projection";
  root: string;
  nodes: ProjectionNode[];
  insertable?: Record<string, string[]>;
  /** Inserted components allowed to receive further children in the proposal. */
  containers?: string[];
  source?: { formatVersion: string | number; designVersion?: 1; packageVersion?: string };
}
export type ExchangeChange =
  | { op: "move"; node: string; parent: string; before?: string }
  | {
      op: "insert";
      parent: string;
      before?: string;
      node: { id: string; component: string; props?: Record<string, JsonValue> };
    }
  | { op: "remove"; node: string; parent: string }
  | { op: "set"; node: string; path: string; value: JsonValue }
  | { op: "unset"; node: string; path: string };
export interface ExchangeProposal extends Identity {
  format: "weiui-proposal";
  changes: ExchangeChange[];
}
export interface ExchangeIssue {
  code: string;
  path: string;
  message: string;
  hint: string;
  node?: string;
  target?: string;
}
export type ExchangeResult =
  | { ok: true; projection: Projection; issues: ExchangeIssue[] }
  | { ok: false; issues: ExchangeIssue[] };

export const targets = ["react", "vue", "svelte", "elements"];
const identity = ["version", "scope", "revision", "catalog", "catalogRevision"] as const;
const field = /^(props|layout)\.([A-Za-z][A-Za-z0-9_-]{0,63})$/;
const componentName = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 128 && value.split(".").every(isValidId);
function keys(obj: Record<string, unknown>, allowed: string[]) {
  return Object.keys(obj).every((key) => allowed.includes(key));
}
function list(value: unknown, valid: (entry: string) => boolean) {
  return (
    Array.isArray(value) &&
    value.every((x) => typeof x === "string" && valid(x)) &&
    new Set(value).size === value.length
  );
}
function record(value: unknown) {
  return value === undefined || (isPlainObject(value) && Object.keys(value).every(isValidId));
}
export function reject(
  code: string,
  path: string,
  message: string,
  hint: string,
  node?: string,
): { ok: false; issues: ExchangeIssue[] } {
  return { ok: false, issues: [{ code, path, message, hint, ...(node ? { node } : {}) }] };
}
const invalid = (path: string) =>
  reject(
    "invalid-exchange",
    path,
    "Invalid or unsupported exchange field.",
    "Open a fresh version 1 projection and submit only listed fields.",
  );

/** Reject lossy conversion (including cycles, sparse arrays and prototype keys) before copying. */
export function copyJson(input: unknown): unknown {
  let remaining = DEFAULT_LIMITS.maxDocumentChars;
  const visit = (value: unknown, depth: number): boolean => {
    if (depth > 32 || --remaining < 0) return false;
    if (typeof value === "string") {
      remaining -= value.length;
      return remaining >= 0;
    }
    if (
      value === null ||
      typeof value === "boolean" ||
      (typeof value === "number" &&
        Number.isFinite(value) &&
        !Object.is(value, -0) &&
        (!Number.isInteger(value) || Number.isSafeInteger(value)))
    )
      return true;
    if (Array.isArray(value)) {
      if (Object.getPrototypeOf(value) !== Array.prototype) return false;
      if (value.length > remaining || Reflect.ownKeys(value).length !== value.length + 1)
        return false;
      for (let i = 0; i < value.length; i++) {
        const descriptor = Object.getOwnPropertyDescriptor(value, i);
        if (
          !descriptor?.enumerable ||
          !("value" in descriptor) ||
          !visit(descriptor.value, depth + 1)
        )
          return false;
      }
      return true;
    }
    if (
      !isPlainObject(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
    )
      return false;
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string" || UNSAFE_KEYS.has(key)) return false;
      remaining -= key.length;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (
        !descriptor?.enumerable ||
        !("value" in descriptor) ||
        !visit(descriptor.value, depth + 1)
      )
        return false;
    }
    return true;
  };
  if (!visit(input, 0)) return;
  const json = JSON.stringify(input);
  if (json.length <= DEFAULT_LIMITS.maxDocumentChars) return JSON.parse(json);
}

function validNode(node: unknown): node is ProjectionNode {
  if (
    !isPlainObject(node) ||
    !keys(node, [
      "id",
      "component",
      "children",
      "props",
      "layout",
      "editable",
      "choices",
      "slot",
      "locked",
      "targets",
    ])
  )
    return false;
  return (
    isValidId(node.id) &&
    componentName(node.component) &&
    record(node.props) &&
    record(node.layout) &&
    (node.slot === undefined || isValidId(node.slot)) &&
    (node.children === undefined ||
      (Array.isArray(node.children) &&
        node.children.length <= DEFAULT_LIMITS.maxChildren &&
        list(node.children, isValidId))) &&
    (node.locked === undefined || typeof node.locked === "boolean") &&
    (node.targets === undefined || list(node.targets, (t) => targets.includes(t))) &&
    list(
      node.editable,
      (p) =>
        p === "children" ||
        p === "remove" ||
        (field.test(p) && isValidId(p.slice(p.indexOf(".") + 1))),
    ) &&
    (!node.locked || (Array.isArray(node.editable) && node.editable.length === 0)) &&
    (node.choices === undefined ||
      (isPlainObject(node.choices) &&
        Object.entries(node.choices).every(([path, values]) => {
          const match = field.exec(path);
          if (!match?.[2] || !Array.isArray(node.editable) || !node.editable.includes(path))
            return false;
          return (
            Array.isArray(values) &&
            values.length > 0 &&
            values.length <= 128 &&
            values.every(
              (v) => typeof v === "string" || typeof v === "boolean" || Number.isFinite(v),
            ) &&
            new Set(values).size === values.length
          );
        })))
  );
}

/** A saved value can predate a narrower set of choices: show the default instead of refusing the file. */
function resetChoices(node: ProjectionNode, at: string): ExchangeIssue[] {
  const issues: ExchangeIssue[] = [];
  for (const [path, values] of Object.entries(node.choices ?? {})) {
    const [group, key] = path.split(".");
    const fields = group === "props" ? node.props : node.layout;
    if (!key || !fields || !Object.hasOwn(fields, key)) continue;
    const value = fields[key];
    if (values.some((choice) => choice === value)) continue;
    delete fields[key];
    issues.push({
      code: "reset-choice",
      node: node.id,
      path: `${at}.${path}`,
      message: `The saved value of ${path} on ${node.id} is not an allowed choice, so its default is shown.`,
      hint: `Choose one of: ${values.map((choice) => JSON.stringify(choice)).join(", ")}.`,
    });
  }
  return issues;
}

export function readProjection(input: unknown): ExchangeResult {
  const data = copyJson(input);
  if (!isPlainObject(data) || data.format !== "weiui-projection" || data.version !== 1)
    return invalid("version");
  if (!keys(data, ["format", ...identity, "root", "nodes", "insertable", "containers", "source"]))
    return invalid("projection");
  if (data.source !== undefined) {
    const source = data.source;
    if (
      !isPlainObject(source) ||
      !keys(source, ["formatVersion", "designVersion", "packageVersion"])
    )
      return invalid("source");
    const v = parseVersion(source.formatVersion);
    if (!v || v.major !== GENUI_VERSION || v.minor > GENUI_MINOR_VERSION)
      return invalid("source.formatVersion");
    if (source.designVersion !== undefined && source.designVersion !== 1)
      return invalid("source.designVersion");
    if (
      source.packageVersion !== undefined &&
      (typeof source.packageVersion !== "string" ||
        !source.packageVersion.trim() ||
        source.packageVersion.length > 128)
    )
      return invalid("source.packageVersion");
  }
  if (
    data.containers !== undefined &&
    !list(
      data.containers,
      (name) => componentName(name) && Object.hasOwn(data.insertable ?? {}, name),
    )
  )
    return invalid("containers");
  for (const key of identity) {
    const v = data[key];
    if (key !== "version" && (typeof v !== "string" || !v.trim() || v.length > 256))
      return invalid(key);
  }
  if (
    data.insertable !== undefined &&
    (!isPlainObject(data.insertable) ||
      !Object.entries(data.insertable).every(
        ([name, props]) => componentName(name) && list(props, isValidId),
      ))
  )
    return invalid("insertable");
  if (
    !Array.isArray(data.nodes) ||
    data.nodes.length > DEFAULT_LIMITS.maxNodes ||
    !isValidId(data.root)
  )
    return invalid("nodes");
  const issues: ExchangeIssue[] = [];
  const nodes = new Map<string, ProjectionNode>();
  for (const [i, node] of data.nodes.entries()) {
    if (!validNode(node)) return invalid(`nodes[${i}]`);
    if (nodes.has(node.id))
      return reject(
        "duplicate-id",
        `nodes[${i}].id`,
        "Duplicate node ID.",
        "Use a distinct ID.",
        node.id,
      );
    nodes.set(node.id, node);
    issues.push(...resetChoices(node, `nodes[${i}]`));
  }
  const reached = new Set<string>();
  const queue: [string, number][] = [[data.root, 1]];
  for (const [id, depth] of queue) {
    const node = nodes.get(id);
    if (!node || depth > DEFAULT_LIMITS.maxDepth || reached.has(id))
      return reject(
        "invalid-tree",
        "children",
        "Missing, repeated or over-nested child.",
        "Restore a single reachable parent per child.",
        id,
      );
    reached.add(id);
    for (const child of node.children ?? []) queue.push([child, depth + 1]);
  }
  for (const id of nodes.keys())
    if (!reached.has(id))
      return reject(
        "orphan",
        "children",
        "Unreachable node.",
        "Reconnect the node to the root.",
        id,
      );
  for (const node of nodes.values())
    for (const target of targets) {
      if (!node.targets?.includes(target))
        issues.push({
          code: "unverified-target",
          node: node.id,
          path: "component",
          target,
          message: "No verified static mapping.",
          hint: "Keep the design and check the target compiler before exporting.",
        });
    }
  return { ok: true, projection: data as unknown as Projection, issues };
}
export function proposeChanges(base: Projection, changes: ExchangeChange[]): ExchangeProposal {
  const { scope, revision, catalog, catalogRevision } = base;
  return {
    format: "weiui-proposal",
    version: 1,
    scope,
    revision,
    catalog,
    catalogRevision,
    changes,
  };
}

/** Decode the envelope and operation shapes before choosing a subset. This grants no edits. */
export function readProposal(
  projection: Projection,
  input: unknown,
): { ok: true; proposal: ExchangeProposal } | { ok: false; issues: ExchangeIssue[] } {
  const proposal = copyJson(input);
  if (
    !isPlainObject(proposal) ||
    proposal.format !== "weiui-proposal" ||
    !keys(proposal, ["format", ...identity, "changes"])
  )
    return invalid("format");
  for (const key of identity)
    if (proposal[key] !== projection[key])
      return reject(
        "stale-revision",
        key,
        "The proposal belongs to a different revision or scope.",
        "Reopen the current file and review the changes again.",
      );
  if (!Array.isArray(proposal.changes) || proposal.changes.length > DEFAULT_LIMITS.maxNodes)
    return invalid("changes");

  for (const [index, c] of proposal.changes.entries()) {
    const at = `changes[${index}]`;
    if (!isPlainObject(c)) return invalid(at);
    if (c.op === "set" || c.op === "unset") {
      if (
        !isValidId(c.node) ||
        typeof c.path !== "string" ||
        !field.test(c.path) ||
        !keys(c, c.op === "set" ? ["op", "node", "path", "value"] : ["op", "node", "path"]) ||
        (c.op === "set" && !Object.hasOwn(c, "value"))
      )
        return invalid(at);
      continue;
    }
    if (
      !isValidId(c.parent) ||
      (c.before !== undefined && !isValidId(c.before)) ||
      !keys(c, c.op === "remove" ? ["op", "node", "parent"] : ["op", "node", "parent", "before"])
    )
      return invalid(at);
    if (c.op === "insert") {
      const item = c.node;
      if (
        !isPlainObject(item) ||
        !keys(item, ["id", "component", "props"]) ||
        !isValidId(item.id) ||
        !componentName(item.component) ||
        !record(item.props)
      )
        return invalid(at);
    } else if ((c.op !== "move" && c.op !== "remove") || !isValidId(c.node)) return invalid(at);
  }
  return { ok: true, proposal: proposal as unknown as ExchangeProposal };
}

/** Apply exactly the selected operations, in order, to a detached copy. Never trust grants in a proposal. */
export function reviewProposal(base: Projection, input: unknown): ExchangeResult {
  const checked = readProjection(base);
  if (!checked.ok) return checked;
  const { projection } = checked;
  const parsed = readProposal(projection, input);
  if (!parsed.ok) return parsed;
  const { proposal } = parsed;
  const nodes = new Map(projection.nodes.map((node) => [node.id, node]));
  const used = new Set(nodes.keys());
  for (const [i, c] of proposal.changes.entries()) {
    const at = `changes[${i}]`;
    const node = c.op === "insert" ? undefined : nodes.get(c.node);
    const refuse = (reason: string) =>
      reject(
        "blocked-change",
        at,
        reason,
        "Check editable fields, parent and anchor against this revision.",
        node?.id,
      );
    if (c.op === "set" || c.op === "unset") {
      if (!node) return refuse("The node is missing.");
      const match = field.exec(c.path);
      if (!match?.[2] || !node.editable.includes(c.path)) return refuse("This field is read-only.");
      const group = match[1] === "props" ? "props" : "layout";
      if (c.op === "set") {
        const choices = node.choices?.[c.path];
        if (choices && !choices.some((value) => value === c.value))
          return reject(
            "invalid-choice",
            `${at}.value`,
            `Value outside the allowed choices for ${c.path}.`,
            "Use one of the values listed in choices for this field, or unset the field.",
            node.id,
          );
        node[group] ??= {};
        node[group][match[2]] = c.value as JsonValue;
      } else if (node[group]) delete node[group][match[2]];
      continue;
    }
    const parent = nodes.get(c.parent);
    if (!parent?.editable.includes("children"))
      return refuse("The parent does not allow child changes.");
    parent.children ??= [];
    const children = parent.children;

    let id: string;
    if (c.op === "insert") {
      const item = c.node;
      if (used.has(item.id)) return refuse("The node ID is already used.");
      const allowed =
        projection.insertable && Object.hasOwn(projection.insertable, item.component)
          ? projection.insertable[item.component]
          : undefined;
      if (
        !Array.isArray(allowed) ||
        !Object.keys(item.props ?? {}).every((p) => allowed.includes(p))
      )
        return refuse("The new component or its fields are not allowed.");
      const added: ProjectionNode = {
        id: item.id,
        component: item.component,
        editable: [
          "remove",
          ...(projection.containers?.includes(item.component) ? ["children"] : []),
          ...allowed.map((p) => `props.${p}`),
        ],
        ...(item.props ? { props: item.props as Record<string, JsonValue> } : {}),
      };
      nodes.set(item.id, added);
      used.add(item.id);
      id = item.id;
    } else {
      if (!node || !children.includes(node.id))
        return refuse("The node is not a child of this parent.");
      if (c.op === "remove") {
        if (
          node.slot ||
          node.component === "ProtectedView" ||
          !node.editable.includes("remove") ||
          node.children?.length
        )
          return refuse("Only removable leaves can be deleted.");
        children.splice(children.indexOf(node.id), 1);
        nodes.delete(node.id);
        continue;
      }
      if (node.slot || node.component === "ProtectedView")
        return refuse("A protected view or slot cannot move.");
      id = node.id;
      children.splice(children.indexOf(id), 1);
    }
    const index = c.before === undefined ? children.length : children.indexOf(c.before);
    if (index < 0) return refuse("The insertion anchor is missing.");
    children.splice(index, 0, id);
  }
  projection.nodes = [...nodes.values()];
  return readProjection(projection);
}
