import { isValidId } from "@weiui/genui";
import {
  type Component,
  catalog,
  components,
  holdsText,
  isComponent,
  isContainer,
  slotFor,
  takes,
  type Value,
} from "./catalog.js";
import {
  type DesignNode,
  type Document,
  type Issue,
  type Language,
  makeNode,
  makeNodes,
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
      props?: Readonly<Record<string, Value>>;
      text?: string;
    }
  | {
      type: "graft";
      at: Destination;
      /** The top node of the subtree, one of `nodes`. */
      root: string;
      /** The subtree's nodes; ids the document already has are renamed, consistently. */
      nodes: readonly DesignNode[];
    }
  | { type: "move"; id: string; at: Destination }
  | { type: "remove"; id: string }
  | { type: "text"; id: string; value: string }
  | { type: "prop"; id: string; key: string; value?: Value }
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

/** Everything a parent takes, as a child or in one of its slots. */
const takenBy = (parent: Component) => components.filter((name) => takes(parent, name));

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
  if (typeof parent.children === "string" && parent.children !== "")
    return problem(
      "at.parent",
      `${parent.component} "${parent.id}" holds text, not child nodes.`,
      'Clear its text first ({ "type": "text", "value": "" }), or place it elsewhere.',
      parent.id,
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
  if (component && !takes(parent.component, component))
    return problem(
      "at.parent",
      `${parent.component} does not hold ${component}.`,
      "Use a parent that accepts it.",
      parent.id,
      takenBy(parent.component),
    );
  // A part that holds exactly one node (an overlay's trigger and its Button) takes no second.
  const held = childrenOf(parent).filter((child) => child !== id);
  if (catalog[parent.component].children === "node" && held.length)
    return problem(
      "at.parent",
      `${parent.component} "${parent.id}" holds exactly one node, and has "${held[0]}".`,
      "Change the node it holds, or place this one elsewhere.",
      parent.id,
      takenBy(parent.component),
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

/**
 * Why a node may not leave its parent: the one node a `node` part holds, or a part its parent
 * requires (a dialog content's title). GenUI's validator refuses the result either way; this
 * says so before, with what to do instead.
 */
function needed(doc: Document, node: DesignNode): Issue | undefined {
  const parent = parentOf(doc, node.id);
  if (!parent) return;
  const entry = catalog[parent.component];
  if (entry.children === "node")
    return problem(
      "id",
      `${parent.component} "${parent.id}" holds exactly one node: "${node.id}".`,
      `Change "${node.id}" instead, or remove "${parent.id}" with it.`,
      node.id,
    );
  const kept = childrenOf(parent).filter(
    (child) =>
      child !== node.id &&
      doc.nodes.some((each) => each.id === child && each.component === node.component),
  );
  if (entry.requires?.includes(node.component) && !kept.length)
    return problem(
      "id",
      `${parent.component} "${parent.id}" needs a ${node.component}: it is what names it.`,
      `Edit "${node.id}" instead, or remove "${parent.id}" with it.`,
      node.id,
    );
  return;
}

/** Why a subtree given to `graft` is not one: every node once, all under `root`. */
function malformed(nodes: readonly DesignNode[], root: string): Issue | undefined {
  const given = new Map<string, DesignNode>();
  for (const [index, node] of nodes.entries()) {
    if (!isValidId(node.id))
      return problem(
        `nodes.${index}.id`,
        "An id starts with a letter and holds up to 64 letters, digits, _ and -.",
        "Give each node a valid id.",
      );
    if (given.has(node.id))
      return problem(`nodes.${index}.id`, `"${node.id}" is listed twice.`, "List each node once.");
    if (!isComponent(node.component))
      return problem(
        `nodes.${index}.component`,
        `"${node.component}" is not in the design catalog.`,
        "Use a component of the catalog.",
        node.id,
        components,
      );
    given.set(node.id, node);
  }
  if (!given.has(root))
    return problem("root", `"${root}" is not one of the nodes.`, "Name the subtree's top node.");
  const reached = new Set<string>();
  const visit = (id: string): Issue | undefined => {
    const node = given.get(id);
    if (!node)
      return problem("nodes", `"${id}" is a child but not one of the nodes.`, "List it too.", id);
    if (reached.has(id))
      return problem("nodes", `"${id}" is under two parents.`, "Put each node under one.", id);
    reached.add(id);
    for (const child of childrenOf(node)) {
      const issue = visit(child);
      if (issue) return issue;
    }
    return undefined;
  };
  const issue = visit(root);
  if (issue) return issue;
  const stray = nodes.find((node) => !reached.has(node.id));
  return stray
    ? problem("nodes", `"${stray.id}" is not under "${root}".`, "Leave it out.", stray.id)
    : undefined;
}

/** Why `edit` leaves the document as it is for this command; nothing when it applies or
 * changes nothing. `path` is relative to the command. Values are checked when it is applied. */
export function refuse(doc: Document, command: Command): Issue | undefined {
  if (command.type === "undo" || command.type === "redo" || command.type === "load") return;
  if (command.type === "graft") {
    const issue = malformed(command.nodes, command.root);
    if (issue) return issue;
    const top = command.nodes.find((node) => node.id === command.root);
    const at = placement(doc, command.at, undefined, top?.component);
    return at && at !== "same" ? at : undefined;
  }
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
    if (text !== undefined && !holdsText(component))
      return problem("text", `${component} holds no text.`, "Leave text out.");
    return;
  }
  const node = doc.nodes.find((item) => item.id === command.id);
  if (!node)
    return problem("id", `"${command.id}" is not a node.`, "Read the document for its ids.");
  if (command.type === "move") {
    const at = placement(doc, command.at, node.id);
    if (at === "same") return;
    if (at) return at;
    return command.at.parent === parentOf(doc, node.id)?.id ? undefined : needed(doc, node);
  }
  if (command.type === "remove" && node.id === doc.root)
    return problem("id", "The root is not removed.", "Remove its children instead.", node.id);
  if (command.type === "remove") return needed(doc, node);
  if (command.type === "text") {
    if (!holdsText(node.component))
      return problem(
        "id",
        `${node.component} "${node.id}" holds no text.`,
        "Give the id of a node that holds text.",
        node.id,
        components.filter(holdsText),
      );
    if (childrenOf(node).length)
      return problem(
        "id",
        `${node.component} "${node.id}" holds child nodes, not text.`,
        "Remove or move its children first, or edit the text of one of them.",
        node.id,
      );
  }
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

/** A node and everything under it, depth first: what `graft` takes back (copy, paste, duplicate). */
export function subtree(doc: Document, id: string): DesignNode[] {
  const all = new Map(doc.nodes.map((node) => [node.id, node]));
  const out: DesignNode[] = [];
  const visit = (key: string) => {
    const node = all.get(key);
    if (!node) return;
    out.push(structuredClone(node));
    childrenOf(node).forEach(visit);
  };
  visit(id);
  return out;
}

/**
 * What adding a component from the palette sends: its insert and, for a component with parts,
 * one of each part at its place (under the owner, or under the part it sits in), in catalog
 * order. Parts that need a `value` share one, so a tab's trigger names its content. A node that
 * is valid only with what it holds (the one node of a `node` part, a part another requires) comes
 * with it, in one `graft`: an overlay's trigger with its Button, a dialog's content with its title.
 */
export function starter(
  doc: Document,
  component: Component,
  at: Destination,
  locale?: Language,
): Command[] {
  const taken = new Set(doc.nodes.map((node) => node.id));
  const fresh = () => {
    for (let serial = 1; ; serial++) {
      const id = `n${serial}`;
      if (!taken.has(id)) {
        taken.add(id);
        return id;
      }
    }
  };
  const language = locale ? { locale } : {};
  const written = locale ?? (doc.locale === "zh" ? "zh" : "en");
  const incomplete = (name: Component) =>
    catalog[name].children === "node" || (catalog[name].requires?.length ?? 0) > 0;
  /** A node and, depth first, what it must hold to be valid. */
  type Props = Readonly<Record<string, Value>>;
  const id = fresh();
  const commands: Command[] = [];
  const placed = new Map<string, { id: string; count: number }>();
  const add = (name: Component, nodeId: string, where: Destination, values?: Props) => {
    if (!incomplete(name)) {
      commands.push({
        type: "insert",
        component: name,
        at: where,
        id: nodeId,
        ...(values ? { props: values } : {}),
        ...language,
      });
      placed.set(name, { id: nodeId, count: 0 });
      return;
    }
    const nodes = makeNodes(nodeId, name, written, fresh);
    if (values)
      nodes[0] = { ...(nodes[0] as DesignNode), props: { ...nodes[0]?.props, ...values } };
    commands.push({ type: "graft", at: where, root: nodeId, nodes });
    // The parts it came with are placed: none is added twice.
    for (const node of nodes)
      if (catalog[node.component].owner === component)
        placed.set(node.component, { id: node.id, count: childrenOf(node).length });
  };
  add(component, id, at);
  if (catalog[component].part) return commands;
  let shared: string | undefined;
  for (const name of components) {
    const entry = catalog[name];
    if (placed.has(name) || entry.owner !== component || !entry.part) continue;
    const parent = placed.get(entry.parent ?? component);
    if (!parent) continue;
    const partId = fresh();
    const valued = entry.fields.some((field) => field.key === "value" && field.required);
    if (valued) shared ??= partId;
    add(
      name,
      partId,
      { parent: parent.id, index: parent.count++ },
      valued && shared ? { value: shared } : undefined,
    );
  }
  return commands;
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

/** The node with the slot it fills in `parent`, or with none. */
function slotted(node: DesignNode, parent: Component): DesignNode {
  const { slot: _, ...rest } = node;
  const slot = slotFor(parent, node.component);
  return slot === undefined ? rest : { ...rest, slot };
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
  const parentComponent = (at: Destination) => nodes.get(at.parent)?.component as Component;
  if (command.type === "insert") {
    let id = command.id;
    for (let serial = 1; id === undefined; serial++) {
      if (!nodes.has(`n${serial}`)) id = `n${serial}`;
    }
    const locale = command.locale ?? (doc.locale === "zh" ? "zh" : "en");
    const made = makeNode(id, command.component, locale);
    if (command.props) made.props = { ...made.props, ...command.props };
    if (command.text !== undefined) made.children = command.text;
    nodes.set(id, slotted(made, parentComponent(command.at)));
    place(id, command.at);
    return result(id);
  }
  if (command.type === "graft") {
    // Ids the document has get a suffix; every reference to them follows.
    const taken = new Set([...nodes.keys(), ...command.nodes.map((node) => node.id)]);
    const names = new Map<string, string>();
    for (const node of command.nodes) {
      let id = node.id;
      for (let serial = 2; nodes.has(id); serial++) {
        const candidate = `${node.id.slice(0, 58)}-${serial}`;
        if (!taken.has(candidate)) id = candidate;
      }
      taken.add(id);
      names.set(node.id, id);
    }
    const rename = (id: string) => names.get(id) ?? id;
    for (const node of command.nodes) {
      const copy: DesignNode = structuredClone(node);
      copy.id = rename(node.id);
      if (Array.isArray(node.children)) copy.children = node.children.map(rename);
      nodes.set(
        copy.id,
        node.id === command.root ? slotted(copy, parentComponent(command.at)) : copy,
      );
    }
    const root = rename(command.root);
    place(root, command.at);
    return result(root);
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
    nodes.set(node.id, slotted(node, parentComponent(command.at)));
    place(node.id, { parent: command.at.parent, index: command.at.index - (before ? 1 : 0) });
    return result(node.id);
  }
  if (command.type === "text") {
    if (node.children === command.value) return state;
    nodes.set(node.id, { ...node, children: command.value });
  } else if (command.type === "prop") {
    const was = node.props?.[command.key];
    if (JSON.stringify(was) === JSON.stringify(command.value)) return state;
    const props = { ...node.props };
    if (command.value === undefined) delete props[command.key];
    else props[command.key] = command.value;
    nodes.set(node.id, { ...node, props });
  } else return state;
  return result(node.id);
}
