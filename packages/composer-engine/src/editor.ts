import { type Component, catalog, isContainer, type Scalar } from "./catalog.js";
import {
  type DesignNode,
  type Document,
  type Language,
  makeNode,
  readDocument,
} from "./document.js";

interface Snapshot {
  doc: Document;
  selected: string;
}
export interface Editor extends Snapshot {
  past: Snapshot[];
  future: Snapshot[];
}
export interface Destination {
  parent: string;
  index: number;
}
export type Command =
  | { type: "select"; id: string }
  | { type: "insert"; component: Component; locale: Language; at: Destination }
  | { type: "move"; id: string; at: Destination }
  | { type: "remove"; id: string }
  | { type: "text"; id: string; value: string }
  | { type: "prop"; id: string; key: string; value?: Scalar }
  | { type: "load"; doc: Document }
  | { type: "undo" | "redo" };

export function openEditor(doc: Document): Editor {
  return { doc: readDocument(doc), selected: doc.root, past: [], future: [] };
}
export const childrenOf = (node: DesignNode): string[] =>
  Array.isArray(node.children) ? node.children : [];
export const parentOf = (doc: Document, id: string) =>
  doc.nodes.find((node) => childrenOf(node).includes(id));

/** Slots are indexed before detaching the dragged node, including the slot after the last child. */
export function canPlace(doc: Document, at: Destination, id?: string, adding?: Component): boolean {
  const parent = doc.nodes.find((node) => node.id === at.parent);
  if (
    !parent ||
    !isContainer(parent.component) ||
    !Number.isInteger(at.index) ||
    at.index < 0 ||
    at.index > childrenOf(parent).length
  )
    return false;
  const component = id ? doc.nodes.find((item) => item.id === id)?.component : adding;
  if (component && !catalog[parent.component].accepts.includes(component)) return false;
  if (!id) return true;
  if (id === doc.root || !parentOf(doc, id)) return false;
  for (let cursor: DesignNode | undefined = parent; cursor; cursor = parentOf(doc, cursor.id)) {
    if (cursor.id === id) return false;
  }
  const index = childrenOf(parent).indexOf(id);
  return index === -1 || (at.index !== index && at.index !== index + 1);
}

export type LayerStep = "previous" | "next" | "parent" | "child";

/** Navigation and reparenting use the same pre-detach slots as a pointer drop. */
export function stepLayer(
  { doc, selected }: Snapshot,
  step: LayerStep,
  move: boolean,
): Command | undefined {
  const parent = parentOf(doc, selected);
  const siblings = parent ? childrenOf(parent) : [];
  const index = siblings.indexOf(selected);
  const previous = siblings[index - 1];
  if (!move) {
    const node = doc.nodes.find((item) => item.id === selected);
    const id =
      step === "parent"
        ? parent?.id
        : step === "child"
          ? node && childrenOf(node)[0]
          : step === "previous"
            ? previous
            : siblings[index + 1];
    return id ? { type: "select", id } : undefined;
  }
  if (!parent) return;
  let at: Destination;
  if (step === "parent") {
    const grandparent = parentOf(doc, parent.id);
    if (!grandparent) return;
    at = { parent: grandparent.id, index: childrenOf(grandparent).indexOf(parent.id) + 1 };
  } else if (step === "child") {
    const container = doc.nodes.find((item) => item.id === previous);
    if (!container) return;
    at = { parent: container.id, index: childrenOf(container).length };
  } else {
    at = { parent: parent.id, index: index + (step === "previous" ? -1 : 2) };
  }
  return canPlace(doc, at, selected) ? { type: "move", id: selected, at } : undefined;
}

export function edit(state: Editor, command: Command): Editor {
  const { doc, selected, past, future } = state;
  const current = { doc, selected };
  if (command.type === "select")
    return doc.nodes.some((node) => node.id === command.id)
      ? { ...state, selected: command.id }
      : state;
  if (command.type === "undo" || command.type === "redo") {
    const undo = command.type === "undo";
    const target = (undo ? past : future).at(-1);
    return target
      ? {
          ...target,
          past: undo ? past.slice(0, -1) : [...past, current],
          future: undo ? [...future, current] : future.slice(0, -1),
        }
      : state;
  }
  const commit = (next: Document, id: string): Editor => {
    const validated = readDocument(next);
    return { doc: validated, selected: id, past: [...past.slice(-79), current], future: [] };
  };
  if (command.type === "load") return commit(command.doc, command.doc.root);
  const nodes = new Map(doc.nodes.map((node) => [node.id, node]));
  const id = "id" in command ? command.id : undefined;
  const node = id ? nodes.get(id) : undefined;
  const parent = id ? parentOf(doc, id) : undefined;
  let nextId = selected;
  if (command.type === "insert" || command.type === "move" || command.type === "remove") {
    if (
      command.type !== "remove" &&
      !canPlace(doc, command.at, id, command.type === "insert" ? command.component : undefined)
    )
      return state;
    if (parent)
      nodes.set(parent.id, {
        ...parent,
        children: childrenOf(parent).filter((child) => child !== id),
      });
    if (command.type === "remove") {
      if (!node || !parent) return state;
      const remove = (key: string) => {
        const item = nodes.get(key);
        if (!item) return;
        nodes.delete(key);
        childrenOf(item).forEach(remove);
      };
      remove(node.id);
      nextId = parent.id;
    } else {
      const target = nodes.get(command.at.parent);
      if (!target) return state;
      const children = [...childrenOf(target)];
      let index = command.at.index;
      if (command.type === "insert") {
        let serial = 1;
        while (nodes.has(`n${serial}`)) serial++;
        nextId = `n${serial}`;
        nodes.set(nextId, makeNode(nextId, command.component, command.locale));
      } else {
        nextId = command.id;
        if (parent?.id === target.id && childrenOf(parent).indexOf(nextId) < index) index--;
      }
      children.splice(index, 0, nextId);
      nodes.set(target.id, { ...target, children });
    }
  } else if (node && command.type === "text") {
    if (node.children === command.value || catalog[node.component].children !== "text")
      return state;
    nodes.set(node.id, { ...node, children: command.value });
  } else if (node && command.type === "prop") {
    if (node.props?.[command.key] === command.value) return state;
    const props = { ...node.props };
    if (command.value === undefined) delete props[command.key];
    else props[command.key] = command.value;
    nodes.set(node.id, { ...node, props });
  } else return state;
  return commit({ ...doc, nodes: [...nodes.values()] }, nextId);
}
