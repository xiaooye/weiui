/*
 * The docs Composer keeps a nested tree (`{ id, type, props, children: [...], text }`). The same
 * interface as a flat document, so Composer, agents and runtimes can share one format (ROADMAP O).
 * The result is validated like any other document: a prop the catalog does not hold is reported.
 */

import { GENUI_VERSION, type GenDocumentInput, type GenNodeInput, type JsonValue } from "./format";

export interface NestedNode {
  readonly id: string;
  readonly type: string;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly children?: readonly NestedNode[];
  readonly text?: string;
}

/** A nested tree as a flat document. Several top-level nodes are wrapped in a `Stack`. */
export function fromNestedTree(tree: readonly NestedNode[], rootId = "root"): GenDocumentInput {
  const nodes: GenNodeInput[] = [];
  const add = (node: NestedNode): string => {
    const entry: GenNodeInput = {
      id: node.id,
      component: node.type,
      props: { ...(node.props ?? {}) } as Record<string, JsonValue>,
    };
    nodes.push(entry);
    const children = node.children ?? [];
    if (children.length > 0) entry.children = children.map(add);
    else if (node.text !== undefined) entry.children = node.text;
    return node.id;
  };
  if (tree.length === 1 && tree[0] !== undefined) {
    const root = add(tree[0]);
    return { version: GENUI_VERSION, root, nodes };
  }
  const wrapper: GenNodeInput = { id: rootId, component: "Stack", props: {}, children: [] };
  nodes.push(wrapper);
  wrapper.children = tree.map(add);
  return { version: GENUI_VERSION, root: rootId, nodes };
}
