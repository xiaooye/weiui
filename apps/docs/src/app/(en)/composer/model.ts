/*
 * What the workbench works out from a document and the catalog: nothing here names a component,
 * a prop or a part; everything comes from the engine's `catalog`.
 */

import {
  type Box,
  type Component,
  canPlace,
  catalog,
  childrenOf,
  components,
  type DesignNode,
  type Destination,
  type Document,
  holdsText,
  type Point,
  parentOf,
  takes,
  type Value,
} from "@weiui/composer-engine";

export const nodeOf = (doc: Document, id: string): DesignNode | undefined =>
  doc.nodes.find((node) => node.id === id);

/** The node's ancestors, its parent first. */
export function ancestry(doc: Document, id: string): DesignNode[] {
  const chain: DesignNode[] = [];
  for (let parent = parentOf(doc, id); parent; parent = parentOf(doc, parent.id))
    chain.push(parent);
  return chain;
}

/** Whether `id` is `ancestor` or sits somewhere under it. */
export const within = (doc: Document, id: string, ancestor: string): boolean =>
  id === ancestor || ancestry(doc, id).some((node) => node.id === ancestor);

/** How deep each node sits under the root. */
export function depths(doc: Document): Map<string, number> {
  const result = new Map<string, number>();
  const walk = (id: string, depth: number) => {
    const node = nodeOf(doc, id);
    if (!node || result.has(id)) return;
    result.set(id, depth);
    for (const child of childrenOf(node)) walk(child, depth + 1);
  };
  walk(doc.root, 0);
  return result;
}

export const textOf = (node: DesignNode): string | undefined =>
  typeof node.children === "string" ? node.children : undefined;

/** Whether its text can be edited in place: it holds text and no child nodes. */
export const editsText = (node: DesignNode): boolean =>
  holdsText(node.component) && !(Array.isArray(node.children) && node.children.length > 0);

/** What names the node to a person: its text, its label, or its first plain text field. */
export function captionOf(node: DesignNode): string {
  const text = textOf(node);
  if (text) return text;
  const props = node.props ?? {};
  if (typeof props.label === "string" && props.label) return props.label;
  for (const field of catalog[node.component].fields) {
    const value = props[field.key];
    if (field.type.type === "string" && !field.type.enum && !field.type.format && value)
      return String(value);
  }
  return "";
}

/** What to select once a node is removed: the next sibling, the previous one, or the parent. */
export function neighbour(doc: Document, id: string): string | undefined {
  const parent = parentOf(doc, id);
  if (!parent) return undefined;
  const ids = childrenOf(parent);
  const index = ids.indexOf(id);
  return ids[index + 1] ?? ids[index - 1] ?? parent.id;
}

/** Catalog names a person adds from the palette, grouped by kind in catalog order. */
export function paletteGroups(): [string, Component[]][] {
  const groups = new Map<string, Component[]>();
  for (const name of components) {
    const { kind } = catalog[name];
    if (kind === "part") continue;
    groups.set(kind, [...(groups.get(kind) ?? []), name]);
  }
  return [...groups];
}

/** The node parts or slot fillers can be added inside: the selection, or the nearest ancestor
 * that takes some; with what it takes and the slot each fills. */
export function contextual(
  doc: Document,
  selected: string,
): { host: DesignNode; items: { component: Component; slot?: string }[] } | undefined {
  const node = nodeOf(doc, selected);
  for (const host of node ? [node, ...ancestry(doc, selected)] : []) {
    const entry = catalog[host.component];
    const items: { component: Component; slot?: string }[] = components
      .filter((name) => catalog[name].kind === "part" && takes(host.component, name))
      .map((component) => ({ component }));
    for (const [slot, fillers] of Object.entries(entry.slots)) {
      for (const component of fillers) items.push({ component, slot });
    }
    if (items.length) return { host, items };
  }
  return undefined;
}

/** Where a component added from the palette goes: into the selection when it takes it, otherwise
 * after the selection, or after the nearest ancestor whose parent takes it. */
export function placeFor(
  doc: Document,
  selected: string,
  component: Component,
): Destination | undefined {
  const node = nodeOf(doc, selected);
  if (!node) return undefined;
  const into = { parent: node.id, index: childrenOf(node).length };
  if (canPlace(doc, into, undefined, component)) return into;
  let child = node;
  for (let parent = parentOf(doc, child.id); parent; parent = parentOf(doc, parent.id)) {
    const at = { parent: parent.id, index: childrenOf(parent).indexOf(child.id) + 1 };
    if (canPlace(doc, at, undefined, component)) return at;
    child = parent;
  }
  return undefined;
}

/** Into the end of `host`, when it takes the component. */
export function intoEnd(doc: Document, host: DesignNode, component: Component) {
  const at = { parent: host.id, index: childrenOf(host).length };
  return canPlace(doc, at, undefined, component) ? at : undefined;
}

export type Edge = "before" | "after" | "into";

/** A drop on a row of the layer tree: its upper part before it, its lower part after it, its
 * middle into it when it is a container that takes what is dropped. */
export function layerDrop(
  doc: Document,
  id: string,
  fraction: number,
  moving?: string,
  adding?: Component,
): { at: Destination; edge: Edge } | undefined {
  const node = nodeOf(doc, id);
  if (!node) return undefined;
  const parent = parentOf(doc, id);
  const into = { parent: id, index: childrenOf(node).length };
  const fits = (at: Destination) => canPlace(doc, at, moving, adding);
  const middle = fraction > 0.25 && fraction < 0.75;
  if ((middle || !parent) && fits(into)) return { at: into, edge: "into" };
  if (!parent) return undefined;
  const index = childrenOf(parent).indexOf(id);
  const at = { parent: parent.id, index: fraction < 0.5 ? index : index + 1 };
  if (fits(at)) return { at, edge: fraction < 0.5 ? "before" : "after" };
  return fits(into) ? { at: into, edge: "into" } : undefined;
}

/**
 * The document the canvas draws to show a node that has no box now: every part with a `value`
 * on the way to it, whose owner's `state` holds such values, becomes where the owner starts
 * (the panel of a tab, the item of an accordion). The same document when nothing would change.
 */
export function revealed(doc: Document, id: string): Document {
  const node = nodeOf(doc, id);
  if (!node) return doc;
  const chain = [node, ...ancestry(doc, id)];
  const changes = new Map<string, Record<string, Value>>();
  chain.forEach((item, index) => {
    const entry = catalog[item.component];
    const value = item.props?.value;
    if (!entry.part || typeof value !== "string" || !entry.fields.some((f) => f.key === "value"))
      return;
    const owner = chain.slice(index + 1).find((each) => each.component === entry.owner);
    if (!owner) return;
    const ownerEntry = catalog[owner.component];
    const state = ownerEntry.fields.find((field) => field.key === ownerEntry.state);
    if (!state) return;
    const current = (changes.get(owner.id) ?? owner.props)?.[state.key];
    let next: Value | undefined;
    if (state.type.type === "string" && !state.type.enum && current !== value) next = value;
    if (
      state.type.type === "array" &&
      state.type.items.type === "string" &&
      !(Array.isArray(current) && current.includes(value))
    )
      next = [value];
    if (next !== undefined)
      changes.set(owner.id, { ...(changes.get(owner.id) ?? owner.props), [state.key]: next });
  });
  if (!changes.size) return doc;
  return {
    ...doc,
    nodes: doc.nodes.map((item) =>
      changes.has(item.id) ? { ...item, props: changes.get(item.id) } : item,
    ),
  };
}

/** Every rendered node's outermost box, in viewport pixels; a node drawn with no size has none. */
export function measureBoxes(container: ParentNode): Map<string, Box> {
  const boxes = new Map<string, Box>();
  for (const element of container.querySelectorAll<HTMLElement>("[data-genui-node]")) {
    const id = element.dataset.genuiNode;
    if (!id || boxes.has(id)) continue;
    const rect = element.getBoundingClientRect();
    // A collapsed panel keeps its width with no height: not visible either.
    if (rect.width === 0 || rect.height === 0) continue;
    boxes.set(id, rect);
  }
  return boxes;
}

/** The root takes the whole stage, so a drop or click anywhere on it lands in the document. */
export function stretchRoot(boxes: Map<string, Box>, root: string, stage: Box): Map<string, Box> {
  const box = boxes.get(root);
  const result = new Map(boxes);
  result.set(
    root,
    box
      ? {
          left: Math.min(box.left, stage.left),
          top: Math.min(box.top, stage.top),
          right: Math.max(box.right, stage.right),
          bottom: Math.max(box.bottom, stage.bottom),
        }
      : stage,
  );
  return result;
}

/** The deepest node whose box holds the point. */
export function hitAt(
  doc: Document,
  boxes: ReadonlyMap<string, Box>,
  point: Point,
): string | undefined {
  const depth = depths(doc);
  let best: { id: string; depth: number; area: number } | undefined;
  for (const [id, box] of boxes) {
    if (point.x < box.left || point.x > box.right || point.y < box.top || point.y > box.bottom)
      continue;
    const level = depth.get(id);
    if (level === undefined) continue;
    const area = (box.right - box.left) * (box.bottom - box.top);
    if (!best || level > best.depth || (level === best.depth && area < best.area))
      best = { id, depth: level, area };
  }
  return best?.id;
}

/** The line a drop at `at` draws: at the start of the child it goes before, at the end of the
 * one it follows, or the whole parent when it has no drawn children. */
export function dropLine(
  doc: Document,
  boxes: ReadonlyMap<string, Box>,
  at: Destination,
  rtl: boolean,
): { box: Box; line?: Box } | undefined {
  const parent = nodeOf(doc, at.parent);
  const box = boxes.get(at.parent);
  if (!parent || !box) return undefined;
  const ids = childrenOf(parent);
  const before = boxes.get(ids[at.index] ?? "");
  const after = boxes.get(ids[at.index - 1] ?? "");
  if (!before && !after) return { box };
  const one = (before ?? after) as Box;
  const other =
    before && after ? after : boxes.get(ids[before ? at.index + 1 : at.index - 2] ?? "");
  const inline =
    other !== undefined &&
    Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top) > 4 &&
    (one.left >= other.right - 1 || other.left >= one.right - 1);
  const t = 3;
  if (inline) {
    const startEdge = (b: Box) => (rtl ? b.right : b.left);
    const endEdge = (b: Box) => (rtl ? b.left : b.right);
    const x = before ? startEdge(before) : endEdge(after as Box);
    return {
      box,
      line: { left: x - t / 2, right: x + t / 2, top: one.top, bottom: one.bottom },
    };
  }
  const y = before ? before.top : (after as Box).bottom;
  return {
    box,
    line: { left: one.left, right: one.right, top: y - t / 2, bottom: y + t / 2 },
  };
}
