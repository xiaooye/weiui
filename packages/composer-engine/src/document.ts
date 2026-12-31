import {
  canonicalJson,
  GENUI_FORMAT,
  type GenDocumentInput,
  type GenError,
  type GenNodeInput,
  toDocument,
  validateDocument,
} from "@weiui/genui";
import { flowOf, type NodeFlow } from "@weiui/genui/layout";
import {
  type Component,
  catalog,
  components,
  type Field,
  isComponent,
  isContainer,
  isHostComponent,
  notInCatalog,
  type Row,
  rules,
  type Scalar,
  type Value,
  viewRules,
} from "./catalog.js";

export type Language = "en" | "zh";
/** A node of a design. `layout`: its box in its parent, as GenUI's `layout` is (`@weiui/genui/layout`). */
export interface DesignNode
  extends Pick<
    GenNodeInput,
    "id" | "children" | "slot" | "layout" | "at" | "show" | "motion" | LiveField
  > {
  component: Component;
  props?: Record<string, Value>;
}
export interface Document extends Pick<GenDocumentInput, "version" | "root" | "locale"> {
  nodes: DesignNode[];
  /** A view's sample data: what its nodes read while it is drawn here. */
  data?: GenDocumentInput["data"];
}
/** What a view's node says of the application's data and actions: kept as written. */
export const LIVE_FIELDS = ["bind", "on", "when", "each", "loading", "error", "live"] as const;
export type LiveField = (typeof LIVE_FIELDS)[number];
/** How a document is read: with `host`, a view too, by the catalog of a view. */
export interface ReadOptions {
  readonly host?: boolean;
}

/**
 * Whether a document is a view: it has data, a node that reads some or acts, or a component only an
 * application may use.
 */
export function isView(input: unknown): boolean {
  if (!isRecord(input) || !Array.isArray(input.nodes)) return false;
  return (
    input.data !== undefined ||
    input.nodes.some(
      (node) =>
        isRecord(node) &&
        (LIVE_FIELDS.some((field) => node[field] !== undefined) ||
          (typeof node.component === "string" && isHostComponent(node.component))),
    )
  );
}

const NAMES: Readonly<Record<string, string>> = {
  Heading: "标题",
  Text: "正文",
  Button: "按钮",
  Link: "链接",
  Badge: "标记",
  label: "标签",
  description: "说明",
  trigger: "标题",
  item: "选项",
  title: "标题",
  content: "内容",
};
/** How a node lays out its children: what their `layout` resolves against. The root's parent is a block. */
export function flowIn(node: DesignNode | undefined): NodeFlow {
  return node === undefined
    ? flowOf(undefined, {})
    : flowOf(catalog[node.component].flow, node.props ?? {});
}

/** What a required field starts as, so a new node is a valid one. */
function initial(field: Field, id: string, name: string): Value {
  const { type } = field;
  if (type.type === "boolean") return false;
  if (type.type === "array") return [];
  // A record is what a list holds (rows, columns), never a field of its own.
  if (type.type === "record") throw new Error(`${name}.${field.key}: a record outside a list`);
  if (type.type === "dateOrRange") return "2026-01-01";
  // Only a view's catalog has these.
  if (type.type === "union") return initial({ ...field, type: type.of[0] ?? type }, id, name);
  if (type.type === "json") return [];
  if (type.enum?.[0] !== undefined) return type.enum[0];
  if (type.type !== "string") return type.minimum ?? 0;
  if (type.format === "url") return "https://example.com";
  if (type.format === "date") return "2026-01-01";
  return field.key === "value" || type.format === "image" ? id : name;
}

/**
 * A new node with its required fields and placeholder text. One that must hold a node (`node`
 * children, `requires`) is valid once it does: `starter` gives it what it holds.
 */
export function makeNode(id: string, component: Component, locale: Language): DesignNode {
  const node: DesignNode = { id, component };
  const { fields, children, part } = catalog[component];
  const plain = part ?? component;
  const name = locale === "zh" ? (NAMES[plain] ?? plain) : plain;
  if (children === "nodes" || children === "node") node.children = [];
  if (children === "text" || children === "text-or-nodes") node.children = name;
  const props: Record<string, Value> = {};
  for (const field of fields) {
    if (field.required || (field.key === "label" && children !== "text"))
      props[field.key] = initial(field, id, name);
  }
  // What GenUI's profile gives it to start with (a chart's few rows), over the empty values above.
  const given = (rules.components.get(component) ?? viewRules.components.get(component))?.example;
  for (const [key, value] of Object.entries(given ?? {})) {
    if (!isValue(value)) throw new Error(`${component}.${key}: an example a design cannot hold`);
    props[key] = value;
  }
  if (Object.keys(props).length) node.props = props;
  return node;
}

const isScalar = (value: unknown): value is Scalar =>
  typeof value === "boolean" || typeof value === "string" || Number.isFinite(value);
const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
/** A list's record: flat, each cell a scalar or null. */
const isRow = (value: unknown): value is Row =>
  isRecord(value) && Object.values(value).every((cell) => cell === null || isScalar(cell));
/**
 * JSON that is a prop's value in a design, read from JSON of any shape: a scalar, a list of
 * scalars, a list of rows (a table's or a chart's) or a range's two dates. Whether it is the
 * field's type, and within the field's limits, is checked when the document is read.
 */
export function isValue(value: unknown): value is Value {
  if (isScalar(value)) return true;
  if (Array.isArray(value)) return value.every(isScalar) || value.every(isRow);
  return isRecord(value) && typeof value.start === "string" && typeof value.end === "string";
}
/** Keys a row may not have: a JavaScript object literal reads them as something else. */
const UNSAFE_ROW_KEYS = new Set(["__proto__", "constructor", "prototype"]);
/**
 * How much a list of rows holds at most, besides what its field's type says (GenUI's `maxItems`
 * for the rows, `maxStringLength` for each text): the keys of one row, a key's length, and the
 * whole list written as JSON.
 */
export const ROW_LIMITS = {
  keys: 50,
  keyLength: 64,
  chars: rules.limits.maxDataChars,
} as const;

/**
 * Why a list of rows is more than a design holds, or has a key it may not. How each message
 * begins tells `explain` (issues.ts) which limit it is: keep them as they are.
 */
function rowProblem(rows: readonly Row[], at: string, nodeId: string): Issue | undefined {
  const issue = (code: Issue["code"], path: string, message: string, hint: string): Issue => ({
    code,
    path,
    message,
    hint,
    severity: "error",
    nodeId,
  });
  for (const [index, row] of rows.entries()) {
    const keys = Object.keys(row);
    if (keys.length > ROW_LIMITS.keys)
      return issue(
        "invalid-prop",
        `${at}.${index}`,
        `A row has ${keys.length} keys: more than ${ROW_LIMITS.keys}.`,
        "Keep the keys its columns show.",
      );
    for (const key of keys) {
      const shown = key.slice(0, 40);
      if (UNSAFE_ROW_KEYS.has(key))
        return issue(
          "unsafe-key",
          `${at}.${index}.${shown}`,
          `"${shown}" is not allowed as a key.`,
          "Name the key otherwise.",
        );
      if (key.length > ROW_LIMITS.keyLength)
        return issue(
          "too-long",
          `${at}.${index}.${shown}`,
          `A key of ${key.length} characters is more than ${ROW_LIMITS.keyLength}.`,
          `Shorten it to ${ROW_LIMITS.keyLength}.`,
        );
    }
  }
  const chars = JSON.stringify(rows).length;
  if (chars > ROW_LIMITS.chars)
    return issue(
      "too-long",
      at,
      `The rows are ${chars} characters of JSON: more than ${ROW_LIMITS.chars}.`,
      "Keep the rows that show the design; the host gives the rest as data.",
    );
  return;
}

/** What a node that must hold one node is given: the first leaf it accepts (a trigger's Button). */
function filler(component: Component): Component | undefined {
  return catalog[component].accepts.find((name) => {
    const { part, children } = catalog[name];
    return !part && (children === "text" || children === "none");
  });
}

/**
 * A new node and, depth first, what it must hold to be valid: the one node a `node` rule asks for
 * (the first leaf it accepts: a trigger's Button) and the parts it requires (a dialog content's
 * title). `fresh` names the nodes it adds; `${id}-1`, `${id}-2`… when left out.
 */
export function makeNodes(
  id: string,
  component: Component,
  locale: Language,
  fresh?: () => string,
): DesignNode[] {
  let serial = 0;
  const next = fresh ?? (() => `${id}-${++serial}`);
  const node = makeNode(id, component, locale);
  const entry = catalog[component];
  const held = entry.children === "node" ? [filler(component)] : [...(entry.requires ?? [])];
  const below = held.flatMap((child) => (child ? [makeNodes(next(), child, locale, next)] : []));
  if (below.length) node.children = below.map((list) => (list[0] as DesignNode).id);
  return [node, ...below.flat()];
}

export function createDocument(
  locale: Language = "en",
  preset: "blank" | "digest" = "digest",
): Document {
  const zh = locale === "zh";
  const root: DesignNode = { id: "root", component: "Stack", props: { gap: 4 } };
  if (preset === "blank") return { version: GENUI_FORMAT, locale, root: root.id, nodes: [root] };
  return {
    version: GENUI_FORMAT,
    locale,
    root: "root",
    nodes: [
      {
        ...root,
        children: ["title", "detail", "updates", "save"],
      },
      { id: "title", component: "Heading", children: zh ? "每周摘要" : "Weekly digest" },
      {
        id: "detail",
        component: "Text",
        props: { color: "muted" },
        children: zh
          ? "每周五收到一封邮件，了解项目进展。"
          : "Get a project update by email every Friday.",
      },
      {
        id: "updates",
        component: "Switch",
        props: { label: zh ? "接收邮件" : "Email updates", checked: true },
      },
      { id: "save", component: "Button", children: zh ? "保存偏好" : "Save preferences" },
    ],
  };
}

/**
 * One problem, phrased for whoever wrote the document or the command, a model included: where,
 * what, and what to write instead. GenUI's own errors pass through as they are.
 */
export type Issue = Omit<GenError, "code"> & {
  readonly code: GenError["code"] | "invalid-command" | "stale-revision" | "not-in-runtime";
  /** Everything that may be written at `path`, when that is a closed list. */
  readonly allowed?: readonly (string | number)[];
  /** The position, in a batch, of the command that caused it. */
  readonly command?: number;
  /**
   * What a value no prop holds has at `path` (a row's key holding an object): set on a command's
   * value refused for its shape, before the catalog reads it.
   */
  readonly found?: "object" | "list" | "null" | "text" | "number" | "boolean";
};
export class DocumentError extends Error {
  readonly issues: readonly Issue[];
  constructor(issues: readonly Issue[]) {
    const first = issues[0];
    super(`${first?.path || "document"}: ${first?.message ?? "Invalid GenUI"}`);
    this.issues = issues;
  }
}

/** No silent data loss: report every feature a design cannot edit or export. Never throws. */
export function checkDocument(
  input: unknown,
  options: ReadOptions = {},
): {
  doc?: Document;
  issues: Issue[];
  warnings?: Issue[];
} {
  if (options.host && isView(input)) return checkView(input as GenDocumentInput);
  const result = validateDocument(input, rules, { mode: "strict" });
  const rawNodes = isRecord(input) && Array.isArray(input.nodes) ? input.nodes : [];
  // Only structural notices that keep every child are safe to edit. A warning
  // about an unreachable node or an unknown field still means lossy conversion.
  const warnings: Issue[] = [];
  const issues: Issue[] = [];
  for (const issue of result.errors) {
    if (issue.severity === "warning" && issue.code === "invalid-children") {
      warnings.push(issue);
      continue;
    }
    issues.push(explainComponent(issue));
  }
  function explainComponent(issue: GenError): Issue {
    if (issue.code !== "unknown-component") return issue;
    const node = rawNodes.find((raw) => isRecord(raw) && raw.id === issue.nodeId);
    const name = isRecord(node) ? node.component : undefined;
    if (typeof name !== "string" || !Object.hasOwn(notInCatalog, name)) return issue;
    return { ...issue, hint: notInCatalog[name] ?? issue.hint };
  }
  const notices = warnings.length ? { warnings } : {};
  if (!result.tree || issues.length) {
    if (!issues.length)
      issues.push({
        code: "invalid-document",
        path: "",
        message: "Not a GenUI document.",
        hint: "Write { version, root, nodes }.",
        severity: "error",
      });
    return { issues, ...notices };
  }
  const doc = toDocument(result.tree);
  const raw = input as GenDocumentInput;
  const add = (
    code: Issue["code"],
    path: string,
    message: string,
    hint: string,
    allowed?: readonly string[],
    nodeId?: string,
  ) =>
    issues.push({
      code,
      path,
      message,
      hint,
      severity: "error",
      ...(allowed ? { allowed } : {}),
      ...(nodeId ? { nodeId } : {}),
    });
  if (doc.nodes.length !== raw.nodes.length)
    add(
      "unreachable",
      "nodes",
      "A node is listed twice or is not reached from the root.",
      "List every node once, under one parent.",
    );
  const containers = components.filter((name) => isContainer(name) && !catalog[name].part);
  for (const node of raw.nodes) {
    const at = `nodes.${node.id}`;
    if (!isComponent(node.component)) continue;
    const entry = catalog[node.component];
    if (node.id === raw.root && !containers.includes(node.component))
      add(
        "invalid-children",
        `${at}.component`,
        `The root is a container, not ${node.component}.`,
        "Put it inside a container and make that the root.",
        containers,
        node.id,
      );
    // Rows are within the field's type here: what a design holds besides that.
    for (const [key, prop] of Object.entries(node.props ?? {})) {
      if (!Array.isArray(prop) || !prop.length || !prop.every(isRow)) continue;
      const problem = rowProblem(prop, `${at}.props.${key}`, node.id);
      if (problem) issues.push(problem);
    }
    // A range's two dates are a `Date` pair in three runtimes and nothing an attribute can say.
    const value = node.props?.[entry.state ?? ""];
    if (typeof value === "object" && value !== null && !Array.isArray(value))
      add(
        "invalid-prop",
        `${at}.props.${entry.state}`,
        "A range of dates cannot start chosen in a design.",
        "Leave it out, or give one date.",
        undefined,
        node.id,
      );
  }
  return { ...(issues.length ? {} : { doc: doc as Document }), issues, ...notices };
}
/** A view, by its own catalog: everything it says is kept, what it reads of data included. */
function checkView(input: GenDocumentInput): { doc?: Document; issues: Issue[] } {
  const { tree, errors } = validateDocument(input, viewRules, { mode: "strict" });
  const issues: Issue[] = errors.filter((issue) => issue.severity === "error");
  if (issues.length || !tree)
    return {
      issues: issues.length
        ? issues
        : [
            {
              code: "invalid-document",
              path: "",
              message: "Not a GenUI document.",
              hint: "Write { version, root, nodes }.",
              severity: "error",
            },
          ],
    };
  return { doc: { ...toDocument(tree), version: input.version } as Document, issues };
}
export function readDocument(input: unknown, options: ReadOptions = {}): Document {
  const { doc, issues } = checkDocument(input, options);
  if (!doc) throw new DocumentError(issues);
  return doc;
}

/** A name for exactly this content: equal documents have equal revisions, in any process. */
export function revisionOf(doc: Document): string {
  const text = canonicalJson(doc);
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    a = Math.imul(a ^ unit, 2654435761);
    b = Math.imul(b ^ unit, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return [b, a].map((half) => (half >>> 0).toString(16).padStart(8, "0")).join("");
}
export function importJson(source: string, options: ReadOptions = {}): Document {
  if (source.length > rules.limits.maxDocumentChars)
    throw new Error(`> ${rules.limits.maxDocumentChars}`);
  return readDocument(JSON.parse(source), options);
}
export function exportJson(doc: Document): string {
  return canonicalJson(doc, true);
}
