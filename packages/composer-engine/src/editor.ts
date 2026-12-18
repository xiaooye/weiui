import { isValidId } from "@weiui/genui";
import {
  type Component,
  catalog,
  components,
  isComponent,
  isContainer,
  type Scalar,
} from "./catalog.js";
import {
  type DesignNode,
  type Document,
  type Issue,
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
  | {
      type: "insert";
      component: Component;
      at: Destination;
      /** The language of the placeholder text; the document's own when left out. */
      locale?: Language;
      /** Named by the writer so later commands of a batch can refer to it; assigned when left out. */
      id?: string;
      props?: Readonly<Record<string, Scalar>>;
      text?: string;
    }
  | { type: "move"; id: string; at: Destination }
  | { type: "remove"; id: string }
  | { type: "text"; id: string; value: string }
  | { type: "prop"; id: string; key: string; value?: Scalar }
  | { type: "load"; doc: Document }
  | { type: "undo" }
  | { type: "redo" };

export function openEditor(doc: Document): Editor {
  return { doc: readDocument(doc), selected: doc.root, past: [], future: [] };
}
export const childrenOf = (node: DesignNode): string[] =>
  Array.isArray(node.children) ? node.children : [];
export const parentOf = (doc: Document, id: string) =>
  doc.nodes.find((node) => childrenOf(node).includes(id));

const problem = (
  path: string,
  message: string,
  hint: string,
  nodeId?: string,
  allowed?: readonly (string | number)[],
): Issue => ({
  code: "invalid-command",
  path,
  message,
  hint,
  severity: "error",
  ...(nodeId ? { nodeId } : {}),
  ...(allowed ? { allowed } : {}),
});

/** Why a node cannot go to `at`, "same" when it already is there, nothing when it can.
 * Slots are indexed before detaching the dragged node, including the slot after the last child. */
function placement(
  doc: Document,
  at: Destination,
  id?: string,
  adding?: Component,
): Issue | "same" | undefined {
  const parent = doc.nodes.find((node) => node.id === at.parent);
  if (!parent)
    return problem("at.parent", `"${at.parent}" is not a node.`, "Give the id of a container.");
  if (!isContainer(parent.component))
    return problem(
      "at.parent",
      `${parent.component} "${parent.id}" holds no child nodes.`,
      "Place it in a container.",
      parent.id,
      components.filter(isContainer),
    );
  const count = childrenOf(parent).length;
  if (!Number.isInteger(at.index) || at.index < 0 || at.index > count)
    return problem(
      "at.index",
      `"${parent.id}" has slots 0 to ${count}.`,
      `Use ${count} to put it last.`,
      parent.id,
    );
  const component = id ? doc.nodes.find((item) => item.id === id)?.component : adding;
  const { accepts } = catalog[parent.component];
  if (component && !accepts.includes(component))
    return problem(
      "at.parent",
      `${parent.component} does not hold ${component}.`,
      "Use a parent that accepts it.",
      parent.id,
      accepts,
    );
  if (!id) return;
  if (id === doc.root || !parentOf(doc, id))
    return problem("id", `"${id}" does not move.`, "Move a node that has a parent.", id);
  for (let cursor: DesignNode | undefined = parent; cursor; cursor = parentOf(doc, cursor.id)) {
    if (cursor.id === id)
      return problem(
        "at.parent",
        `"${parent.id}" is inside "${id}".`,
        "A node does not move into itself.",
        id,
      );
  }
  const index = childrenOf(parent).indexOf(id);
  return index !== -1 && (at.index === index || at.index === index + 1) ? "same" : undefined;
}
export const canPlace = (doc: Document, at: Destination, id?: string, adding?: Component) =>
  placement(doc, at, id, adding) === undefined;

/** Why `edit` leaves the document as it is for this command; nothing when it applies or
 * changes nothing. `path` is relative to the command. Values are checked when it is applied. */
export function refuse(doc: Document, command: Command): Issue | undefined {
  if (command.type === "undo" || command.type === "redo" || command.type === "load") return;
  if (command.type === "insert") {
    const { component, id, text } = command;
    if (!isComponent(component))
      return problem(
        "component",
        `"${component}" is not in the design catalog.`,
        "Use a component of the catalog.",
        undefined,
        components,
      );
    const at = placement(doc, command.at, undefined, component);
    if (at && at !== "same") return at;
    if (id !== undefined && !isValidId(id))
      return problem(
        "id",
        "An id starts with a letter and holds up to 64 letters, digits, _ and -.",
        "Leave id out to have one assigned.",
      );
    if (doc.nodes.some((node) => node.id === id))
      return problem("id", `"${id}" is already a node.`, "Use a new id, or change that node.", id);
    if (text !== undefined && catalog[component].children !== "text")
      return problem("text", `${component} holds no text.`, "Leave text out.");
    return;
  }
  const node = doc.nodes.find((item) => item.id === command.id);
  if (!node)
    return problem("id", `"${command.id}" is not a node.`, "Read the document for its ids.");
  if (command.type === "move") {
    const at = placement(doc, command.at, node.id);
    return at === "same" ? undefined : at;
  }
  if (command.type === "remove" && node.id === doc.root)
    return problem("id", "The root is not removed.", "Remove its children instead.", node.id);
  if (command.type === "text" && catalog[node.component].children !== "text")
    return problem(
      "id",
      `${node.component} "${node.id}" holds no text.`,
      "Give the id of a node that holds text.",
      node.id,
      components.filter((name) => catalog[name].children === "text"),
    );
  if (command.type === "prop") {
    const keys = catalog[node.component].fields.map((field) => field.key);
    if (!keys.includes(command.key))
      return problem(
        "key",
        `${node.component} has no "${command.key}" to edit.`,
        "Use one of its fields.",
        node.id,
        keys,
      );
  }
  return;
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
  if (refuse(doc, command)) return state;
  const nodes = new Map(doc.nodes.map((node) => [node.id, node]));
  const result = (id: string) => commit({ ...doc, nodes: [...nodes.values()] }, id);
  const place = (id: string, at: Destination) => {
    const target = nodes.get(at.parent);
    if (!target) return;
    const children = [...childrenOf(target)];
    children.splice(at.index, 0, id);
    nodes.set(target.id, { ...target, children });
  };
  if (command.type === "insert") {
    let id = command.id;
    for (let serial = 1; id === undefined; serial++) {
      if (!nodes.has(`n${serial}`)) id = `n${serial}`;
    }
    const locale = command.locale ?? (doc.locale === "zh" ? "zh" : "en");
    const made = makeNode(id, command.component, locale);
    if (command.props) made.props = { ...made.props, ...command.props };
    if (command.text !== undefined) made.children = command.text;
    nodes.set(id, made);
    place(id, command.at);
    return result(id);
  }
  const node = nodes.get(command.id);
  if (!node) return state;
  if (command.type === "move" || command.type === "remove") {
    const parent = parentOf(doc, node.id);
    if (!parent) return state;
    const siblings = childrenOf(parent);
    nodes.set(parent.id, { ...parent, children: siblings.filter((child) => child !== node.id) });
    if (command.type === "remove") {
      const remove = (key: string) => {
        const item = nodes.get(key);
        if (!item) return;
        nodes.delete(key);
        childrenOf(item).forEach(remove);
      };
      remove(node.id);
      return result(parent.id);
    }
    if (placement(doc, command.at, node.id)) return state;
    const before = parent.id === command.at.parent && siblings.indexOf(node.id) < command.at.index;
    place(node.id, { parent: command.at.parent, index: command.at.index - (before ? 1 : 0) });
    return result(node.id);
  }
  if (command.type === "text") {
    if (node.children === command.value) return state;
    nodes.set(node.id, { ...node, children: command.value });
  } else if (command.type === "prop") {
    if (node.props?.[command.key] === command.value) return state;
    const props = { ...node.props };
    if (command.value === undefined) delete props[command.key];
    else props[command.key] = command.value;
    nodes.set(node.id, { ...node, props });
  } else return state;
  return result(node.id);
}
