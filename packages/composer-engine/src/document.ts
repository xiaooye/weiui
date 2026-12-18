import {
  canonicalJson,
  GENUI_FORMAT,
  type GenDocumentInput,
  type GenError,
  type GenNodeInput,
  toDocument,
  validateDocument,
} from "@weiui/genui";
import {
  type Component,
  catalog,
  components,
  type Field,
  isComponent,
  isContainer,
  rules,
  type Value,
} from "./catalog.js";

export type Language = "en" | "zh";
export interface DesignNode extends Pick<GenNodeInput, "id" | "children" | "slot"> {
  component: Component;
  props?: Record<string, Value>;
}
export interface Document extends Pick<GenDocumentInput, "version" | "root" | "locale"> {
  nodes: DesignNode[];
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
};
/** What a required field starts as, so a new node is a valid one. */
function initial(field: Field, id: string, name: string): Value {
  const { type } = field;
  if (type.type === "boolean") return false;
  if (type.type === "array") return [];
  if (type.type === "dateOrRange") return "2026-01-01";
  if (type.enum?.[0] !== undefined) return type.enum[0];
  if (type.type !== "string") return type.minimum ?? 0;
  if (type.format === "url") return "https://example.com";
  if (type.format === "date") return "2026-01-01";
  return field.key === "value" || type.format === "image" ? id : name;
}

/** A new node with what it needs to be valid: its required fields, and placeholder text. */
export function makeNode(id: string, component: Component, locale: Language): DesignNode {
  const node: DesignNode = { id, component };
  const { fields, children, part } = catalog[component];
  const plain = part ?? component;
  const name = locale === "zh" ? (NAMES[plain] ?? plain) : plain;
  if (children === "nodes") node.children = [];
  if (children === "text" || children === "text-or-nodes") node.children = name;
  const props: Record<string, Value> = {};
  for (const field of fields) {
    if (field.required || (field.key === "label" && children !== "text"))
      props[field.key] = initial(field, id, name);
  }
  if (Object.keys(props).length) node.props = props;
  return node;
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
  readonly code: GenError["code"] | "invalid-command" | "stale-revision" | "unknown-field";
  /** Everything that may be written at `path`, when that is a closed list. */
  readonly allowed?: readonly (string | number)[];
  /** The position, in a batch, of the command that caused it. */
  readonly command?: number;
};
export class DocumentError extends Error {
  readonly issues: readonly Issue[];
  constructor(issues: readonly Issue[]) {
    const first = issues[0];
    super(`${first?.path || "document"}: ${first?.message ?? "Invalid GenUI"}`);
    this.issues = issues;
  }
}
const DOCUMENT_KEYS = ["version", "locale", "root", "nodes"];
const NODE_KEYS = ["component", "id", "props", "children", "slot"];

/** No silent data loss: report every feature a design cannot edit or export. Never throws. */
export function checkDocument(input: unknown): { doc?: Document; issues: Issue[] } {
  const result = validateDocument(input, rules, { mode: "strict" });
  const issues: Issue[] = [...result.errors];
  if (!result.tree || issues.length) {
    if (!issues.length)
      issues.push({
        code: "invalid-document",
        path: "",
        message: "Not a GenUI document.",
        hint: "Write { version, root, nodes }.",
        severity: "error",
      });
    return { issues };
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
  for (const key of Object.keys(raw)) {
    if (!DOCUMENT_KEYS.includes(key))
      add(
        "unknown-field",
        key,
        `"${key}" cannot be edited or exported here.`,
        "Leave it out.",
        DOCUMENT_KEYS,
      );
  }
  const containers = components.filter((name) => isContainer(name) && !catalog[name].part);
  for (const node of raw.nodes) {
    const at = `nodes.${node.id}`;
    if (!isComponent(node.component)) continue;
    for (const key of Object.keys(node)) {
      if (!NODE_KEYS.includes(key))
        add(
          "unknown-field",
          `${at}.${key}`,
          `"${key}" cannot be edited or exported here.`,
          "Leave it out.",
          NODE_KEYS,
          node.id,
        );
    }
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
  return issues.length ? { issues } : { doc: doc as Document, issues };
}
export function readDocument(input: unknown): Document {
  const { doc, issues } = checkDocument(input);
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
export function importJson(source: string): Document {
  if (source.length > rules.limits.maxDocumentChars)
    throw new Error(`> ${rules.limits.maxDocumentChars}`);
  return readDocument(JSON.parse(source));
}
export function exportJson(doc: Document): string {
  return canonicalJson(doc, true);
}
