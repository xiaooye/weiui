import {
  canonicalJson,
  createCatalog,
  GENUI_FORMAT,
  type GenDocumentInput,
  type GenNodeInput,
  toDocument,
  validateDocument,
} from "@weiui/genui";
import { type Component, catalog, components, isComponent, type Scalar } from "./catalog.js";

export type Language = "en" | "zh";
export interface DesignNode extends Pick<GenNodeInput, "id" | "children"> {
  component: Component;
  props?: Record<string, Scalar>;
}
export interface Document extends Pick<GenDocumentInput, "version" | "root" | "locale"> {
  nodes: DesignNode[];
}
const rules = createCatalog({ components });

export function makeNode(id: string, component: Component, locale: Language): DesignNode {
  const zh = locale === "zh";
  const node: DesignNode = { id, component };
  const { fields, children } = catalog[component];
  const names: Record<string, string> = { Heading: "标题", Text: "正文", Button: "按钮" };
  if (children === "nodes") node.children = [];
  if (children === "text") node.children = zh ? (names[component] ?? component) : component;
  if (fields.some((field) => field.key === "label")) node.props = { label: zh ? "启用" : "Enable" };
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

/** No silent data loss: reject features the static pilot cannot edit or export. */
export function readDocument(input: unknown): Document {
  const result = validateDocument(input, rules, { mode: "strict" });
  if (!result.tree || result.errors.length) {
    const first = result.errors[0];
    throw new Error(`${first?.path ?? "document"}: ${first?.message ?? "Invalid GenUI"}`);
  }
  const doc = toDocument(result.tree);
  const raw = input as GenDocumentInput;
  if (doc.nodes.length !== raw.nodes.length)
    throw new Error("nodes: unreachable or duplicate node");
  if (Object.keys(raw).some((key) => !["version", "locale", "root", "nodes"].includes(key)))
    throw new Error("version, locale, root, nodes");
  for (const node of raw.nodes) {
    if (
      !isComponent(node.component) ||
      Object.keys(node).some((key) => !["component", "id", "props", "children"].includes(key))
    )
      throw new Error(`${node.id}: component, id, props, children`);
    const { fields, children } = catalog[node.component];
    if (
      (node.id === raw.root && children !== "nodes") ||
      (Array.isArray(node.children) && children !== "nodes" && node.children.length > 0)
    )
      throw new Error(`${node.id}: Stack`);
    for (const key of Object.keys(node.props ?? {})) {
      if (!fields.some((field) => field.key === key)) throw new Error(`${node.id}.${key}`);
    }
  }
  return doc as Document;
}
export function importJson(source: string): Document {
  if (source.length > rules.limits.maxDocumentChars)
    throw new Error(`> ${rules.limits.maxDocumentChars}`);
  return readDocument(JSON.parse(source));
}
export function exportJson(doc: Document): string {
  return canonicalJson(doc, true);
}
