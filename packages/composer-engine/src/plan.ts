import type { WeiFramework } from "@weiui/core/registry";
import { planPart } from "../../genui/dist/render-plan.js";
import type { Component, Scalar } from "./catalog.js";
import type { Document } from "./document.js";

export type Runtime = WeiFramework;
export interface RenderNode {
  readonly id: string;
  readonly component: Component;
  readonly props: Readonly<Record<string, Scalar>>;
  readonly children: readonly RenderNode[];
  readonly text?: string;
  readonly checked?: boolean;
}

/** The renderer only sees validated design data, never editor selection or source code. */
export function renderPlan(document: Document): RenderNode {
  const nodes = new Map(document.nodes.map((node) => [node.id, node]));
  function visit(id: string): RenderNode {
    const node = nodes.get(id);
    if (!node) throw new Error(`Missing node ${id}`);
    const part = planPart<Scalar>(node.component, node.props ?? {});
    return {
      id,
      component: part.component,
      props: part.props,
      ...(part.checked === undefined ? {} : { checked: part.checked }),
      ...(typeof node.children === "string" ? { text: node.children } : {}),
      children: Array.isArray(node.children) ? node.children.map(visit) : [],
    };
  }
  return visit(document.root);
}
