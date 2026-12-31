import { canonicalJson, isValidId } from "@weiui/genui";
import {
  type GenLayout,
  isMovedLayoutKey,
  LAYOUT_KEYS,
  movedProblem,
  validateLayout,
} from "@weiui/genui/layout";
import {
  type Component,
  catalog,
  components,
  type Entry,
  fieldsOf,
  holdsText,
  isComponent,
  isContainer,
  isHostComponent,
  slotFor,
  takes,
  type Value,
} from "./catalog.js";
import {
  type DesignNode,
  type Document,
  flowIn,
  type Issue,
  isView,
  type Language,
  makeNode,
  makeNodes,
  type ReadOptions,
  readDocument,
} from "./document.js";

interface Snapshot {
  doc: Document;
  selected: string;
}
export interface Editor extends Snapshot {
  /**
   * It edits views too: the host's components may be added, and a document that has one, or reads
   * data, is held to the catalog of a view.
   */
  host?: boolean;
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
  | {
      type: "wrap";
      /** Siblings, given in any order: they keep their document order in the new container,
       * which takes the place of the first of them. */
      ids: readonly string[];
      layout: Layout;
      /** A grid's number of columns: as many as the nodes (2 to 12) when left out. */
      columns?: number;
      /** Named by the writer so later commands of a batch can refer to it; assigned when left out. */
      id?: string;
    }
  /** The container's children take its place, in order, and the container goes. */
  | { type: "unwrap"; id: string }
  /**
   * The node becomes another component where it is: its id, its children (or text), its place
   * and its slot stay. Its props become `props`, over the new component's required ones; left
   * out, it keeps those of its props the new component has too, with a value it takes (a Stack's
   * `alignItems` "flex-end" is no Grid's). What of its layout the new
   * component does not take goes, as after a move.
   */
  | {
      type: "replace";
      id: string;
      component: Component;
      props?: Readonly<Record<string, Value>>;
    }
  | { type: "text"; id: string; value: string }
  | { type: "prop"; id: string; key: string; value?: Value }
  /** Sets each key `layout` gives and removes each `null` one; `null` for all of it removes it. */
  | { type: "layout"; id: string; layout: LayoutPatch | null }
  /** Sets a node's `at`, `show` or `motion` whole; `null` removes it. */
  | { type: "field"; id: string; field: NodeField; value: Readonly<Record<string, unknown>> | null }
  /** The sample data a view is drawn with, whole; `null` removes it. */
  | { type: "data"; value: Readonly<Record<string, unknown>> | null }
  | { type: "load"; doc: Document }
  | { type: "undo" }
  | { type: "redo" };

/** What a node says of rooms and of motion, beside its layout. */
export const NODE_FIELDS = ["at", "show", "motion"] as const;
export type NodeField = (typeof NODE_FIELDS)[number];

/** What a `layout` command writes over a node's layout: a key's value, or `null` to remove it. */
export type LayoutPatch = { readonly [Key in keyof GenLayout]?: GenLayout[Key] | null };

/** A layout with `patch` written over it; `undefined` when nothing is left. */
export function patchLayout(
  layout: GenLayout | undefined,
  patch: LayoutPatch | null,
): GenLayout | undefined {
  if (patch === null) return undefined;
  const out: Record<string, unknown> = { ...layout };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else if (value !== undefined) out[key] = value;
  }
  return Object.keys(out).length ? (out as GenLayout) : undefined;
}

/** The node with this layout, or with none. */
function withLayout(node: DesignNode, layout: GenLayout | undefined): DesignNode {
  const { layout: _, ...rest } = node;
  return layout === undefined ? rest : { ...rest, layout };
}

/**
 * Each node's layout without what its parent's flow refuses now (a `span` out of a Grid, `align`
 * against `fill` across a row turned column): what a move, a wrap, an unwrap or a prop leaves.
 * A layout wrong in itself is left for the validator to refuse.
 */
function settle(doc: Document): Document {
  const parents = new Map<string, DesignNode>();
  for (const node of doc.nodes) for (const child of childrenOf(node)) parents.set(child, node);
  let changed = false;
  const nodes = doc.nodes.map((node) => {
    if (node.layout === undefined) return node;
    const { flow } = catalog[node.component];
    const own = { component: node.component, ...(flow ? { container: flow } : {}) };
    if (validateLayout(node.layout, own).problems.length) return node;
    const placed = validateLayout(node.layout, {
      ...own,
      parent: flowIn(parents.get(node.id)).flow,
    });
    if (!placed.problems.length) return node;
    changed = true;
    return withLayout(node, placed.layout);
  });
  return changed ? { ...doc, nodes } : doc;
}

/** Why `layout` cannot be written over the node's, where it is. */
function layouting(doc: Document, node: DesignNode, patch: unknown): Issue | undefined {
  const issue = (path: string, message: string, hint: string, allowed?: readonly string[]) => ({
    ...problem(path, message, hint, node.id, allowed),
    code: "invalid-layout" as const,
  });
  if (patch === null) return;
  if (typeof patch !== "object" || Array.isArray(patch))
    return issue(
      "layout",
      "layout is the keys to set, or null to remove the layout.",
      'Write { "width": "fill" }; a key set to null is removed.',
    );
  const { flow } = catalog[node.component];
  // A key that is a container's prop now: said where it went, set or removed alike.
  const moved = Object.keys(patch).find(isMovedLayoutKey);
  if (moved !== undefined) {
    const found = movedProblem(moved, flow, node.component);
    return issue(`layout.${moved}`, found.message, found.hint);
  }
  const unknown = Object.keys(patch).find(
    (key) => !(LAYOUT_KEYS as readonly string[]).includes(key),
  );
  if (unknown !== undefined)
    return issue(
      `layout.${unknown.slice(0, 40)}`,
      `"${unknown.slice(0, 40)}" is not a layout key.`,
      "Use one of these.",
      LAYOUT_KEYS,
    );
  const layout = patchLayout(node.layout, patch as LayoutPatch);
  if (layout === undefined) return;
  const { problems } = validateLayout(layout, {
    component: node.component,
    ...(flow ? { container: flow } : {}),
    parent: flowIn(parentOf(doc, node.id)).flow,
  });
  const first = problems[0];
  if (!first) return;
  // A key the node has already, and the patch leaves, that the problem is about.
  const kept = Object.keys(node.layout ?? {}).filter(
    (key) =>
      !(key in patch) && (first.path === key || new RegExp(`\\b${key}\\b`).test(first.message)),
  );
  return issue(
    first.path === "" ? "layout" : `layout.${first.path}`,
    first.message,
    kept.length
      ? `${first.hint} It has ${kept.join(" and ")} already: set it to null to remove it.`
      : first.hint,
  );
}

/** What `wrap` puts around nodes: a row or a column of the layout stack, or its grid. */
export type Layout = "row" | "column" | "grid";
export const LAYOUTS: readonly Layout[] = ["row", "column", "grid"];
const wrapper = (layout: Layout, count: number, columns?: number): DesignNode => ({
  id: "",
  component: layout === "grid" ? "Grid" : "Stack",
  props:
    layout === "grid"
      ? { columns: columns ?? Math.min(12, Math.max(2, count)), gap: 4 }
      : { direction: layout, gap: 4 },
  children: [],
});

export function openEditor(doc: Document, options: ReadOptions = {}): Editor {
  return {
    doc: readDocument(doc, options),
    selected: doc.root,
    past: [],
    future: [],
    ...(options.host ? { host: true } : {}),
  };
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
function malformed(nodes: readonly DesignNode[], root: string, host: boolean): Issue | undefined {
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
    if (!isComponent(node.component) && !(host && isHostComponent(node.component)))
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

/** Why the nodes cannot go into a new container where the first of them is: the same rules as
 * an insert of the container there and a move of each node into it. */
function wrapping(doc: Document, command: Extract<Command, { type: "wrap" }>): Issue | undefined {
  const { ids, layout, columns, id } = command;
  if (!LAYOUTS.includes(layout))
    return problem(
      "layout",
      `"${layout}" is not a layout.`,
      "Wrap in a row, a column or a grid.",
      undefined,
      LAYOUTS,
    );
  if (
    columns !== undefined &&
    (layout !== "grid" || !Number.isInteger(columns) || columns < 1 || columns > 12)
  )
    return problem(
      "columns",
      "columns is a grid's number of columns, 1 to 12.",
      "Leave it out to have one chosen.",
    );
  if (id !== undefined && !isValidId(id))
    return problem(
      "id",
      "An id starts with a letter and holds up to 64 letters, digits, _ and -.",
      "Leave id out to have one assigned.",
    );
  if (doc.nodes.some((node) => node.id === id))
    return problem("id", `"${id}" is already a node.`, "Use a new id, or change that node.", id);
  if (!ids.length) return problem("ids", "ids lists the nodes to wrap.", "Name one node or more.");
  const nodes: DesignNode[] = [];
  for (const [index, key] of ids.entries()) {
    const node = doc.nodes.find((item) => item.id === key);
    if (!node)
      return problem(`ids.${index}`, `"${key}" is not a node.`, "Read the document for its ids.");
    if (key === doc.root)
      return problem(`ids.${index}`, "The root is not wrapped.", "Wrap its children instead.", key);
    if (nodes.includes(node))
      return problem(`ids.${index}`, `"${key}" is listed twice.`, "List each node once.", key);
    nodes.push(node);
  }
  const parent = parentOf(doc, ids[0] as string) as DesignNode;
  const stray = ids.findIndex((key) => parentOf(doc, key)?.id !== parent.id);
  if (stray !== -1)
    return problem(
      `ids.${stray}`,
      `"${ids[stray]}" is not a sibling of "${ids[0]}": both must be in "${parent.id}".`,
      "Wrap nodes of one parent; move the others there first.",
      ids[stray],
    );
  const box = wrapper(layout, ids.length, columns);
  const component = box.component as Component;
  if (!takes(parent.component, component))
    return problem(
      "layout",
      `${parent.component} "${parent.id}" does not hold ${component}.`,
      "Wrap nodes whose parent takes a layout container.",
      parent.id,
      takenBy(parent.component),
    );
  const refused = nodes.find((node) => !takes(component, node.component));
  if (refused)
    return problem(
      "ids",
      `${component} does not hold ${refused.component} "${refused.id}".`,
      "Leave it out of the wrap.",
      refused.id,
      takenBy(component),
    );
  // A part the parent requires stays there unless one more of its kind does.
  const kept = childrenOf(parent).filter((child) => !ids.includes(child));
  const required = nodes.find(
    (node) =>
      catalog[parent.component].requires?.includes(node.component) &&
      !kept.some(
        (child) => doc.nodes.find((item) => item.id === child)?.component === node.component,
      ),
  );
  if (required)
    return problem(
      "ids",
      `${parent.component} "${parent.id}" needs a ${required.component} of its own: it is what names it.`,
      `Leave "${required.id}" out of the wrap.`,
      required.id,
    );
  return undefined;
}

/** Why the container's children cannot take its place. */
function unwrapping(doc: Document, node: DesignNode): Issue | undefined {
  if (node.id === doc.root)
    return problem("id", "The root is not unwrapped.", "Unwrap one of its children.", node.id);
  if (!isContainer(node.component) || typeof node.children === "string")
    return problem(
      "id",
      `${node.component} "${node.id}" holds no child nodes.`,
      "Unwrap a container.",
      node.id,
    );
  const parent = parentOf(doc, node.id) as DesignNode;
  const children = childrenOf(node).map((id) => doc.nodes.find((item) => item.id === id));
  const refused = children.find((child) => child && !takes(parent.component, child.component));
  if (refused)
    return problem(
      "id",
      `${parent.component} "${parent.id}" does not hold ${refused.component} "${refused.id}".`,
      `Move "${refused.id}" out first, or keep "${node.id}".`,
      refused.id,
      takenBy(parent.component),
    );
  if (catalog[parent.component].children === "node" && children.length !== 1)
    return problem(
      "id",
      `${parent.component} "${parent.id}" holds exactly one node, and "${node.id}" holds ${children.length}.`,
      "Keep the container, or leave it one child.",
      node.id,
    );
  const kept = childrenOf(parent).filter((child) => child !== node.id);
  const lost =
    catalog[parent.component].requires?.includes(node.component) &&
    !kept.some(
      (child) => doc.nodes.find((item) => item.id === child)?.component === node.component,
    );
  return lost ? needed(doc, node) : undefined;
}

/** The components that a node holding these children and this text may become where it is. */
function replacements(doc: Document, node: DesignNode): Component[] {
  const parent = parentOf(doc, node.id);
  const kids = childrenOf(node).flatMap((id) => doc.nodes.find((item) => item.id === id) ?? []);
  const text = typeof node.children === "string" && node.children !== "";
  return components.filter(
    (name) =>
      (parent
        ? takes(parent.component, name) && slotFor(parent.component, name) === node.slot
        : isContainer(name) && !catalog[name].part) &&
      (!text || holdsText(name)) &&
      (!kids.length || isContainer(name)) &&
      (catalog[name].children !== "node" || kids.length === 1) &&
      kids.every(
        (kid) => takes(name, kid.component) && slotFor(name, kid.component) === kid.slot,
      ) &&
      (catalog[name].requires ?? []).every((part) => kids.some((kid) => kid.component === part)),
  );
}

/** Why the node cannot become `component` where it is, with what it could become instead. */
function replacing(
  doc: Document,
  node: DesignNode,
  command: Extract<Command, { type: "replace" }>,
): Issue | undefined {
  const { component } = command;
  if (!isComponent(component))
    return problem(
      "component",
      `"${component}" is not in the design catalog.`,
      "Use a component of the catalog.",
      node.id,
      components,
    );
  if (component === node.component) return;
  const refuse = (message: string, hint: string) =>
    problem("component", message, hint, node.id, replacements(doc, node));
  const entry = catalog[component];
  const parent = parentOf(doc, node.id);
  if (!parent && (!isContainer(component) || entry.part))
    return refuse(
      `The root is a container, not ${component}.`,
      "Use one of these, or replace a node under the root.",
    );
  if (parent) {
    if (!takes(parent.component, component))
      return refuse(
        `${parent.component} "${parent.id}" does not hold ${component}.`,
        "Use one of these, or move the node to a parent that takes it first.",
      );
    const slot = slotFor(parent.component, component);
    if (slot !== node.slot)
      return refuse(
        `${component} would fill ${slot === undefined ? "no slot" : `the "${slot}" slot`} of ${parent.component} "${parent.id}", where "${node.id}" fills ${node.slot === undefined ? "none" : `"${node.slot}"`}.`,
        "A node keeps its slot: use one of these.",
      );
    const others = childrenOf(parent).filter(
      (child) =>
        child !== node.id &&
        doc.nodes.some((each) => each.id === child && each.component === node.component),
    );
    if (catalog[parent.component].requires?.includes(node.component) && !others.length)
      return refuse(
        `${parent.component} "${parent.id}" needs a ${node.component}: it is what names it.`,
        `Keep "${node.id}" a ${node.component}, or add another first.`,
      );
  }
  const kids = childrenOf(node).flatMap((id) => doc.nodes.find((item) => item.id === id) ?? []);
  if (typeof node.children === "string" && node.children !== "" && !holdsText(component))
    return refuse(
      `${component} holds no text, and "${node.id}" holds "${node.children.slice(0, 40)}".`,
      'Clear its text first ({ "type": "text", "value": "" }), or use one of these.',
    );
  if (kids.length && !isContainer(component))
    return refuse(
      `${component} holds no child nodes, and "${node.id}" holds ${kids.length}.`,
      "Move or remove its children first, or use one of these.",
    );
  if (entry.children === "node" && kids.length !== 1)
    return refuse(
      `${component} holds exactly one node, and "${node.id}" holds ${kids.length}.`,
      "Leave it one child first, or use one of these.",
    );
  for (const kid of kids) {
    if (!takes(component, kid.component))
      return refuse(
        `${component} does not hold ${kid.component} "${kid.id}".`,
        `Move "${kid.id}" out first, or use one of these.`,
      );
    const slot = slotFor(component, kid.component);
    if (slot !== kid.slot)
      return refuse(
        `In ${component}, ${kid.component} "${kid.id}" would fill ${slot === undefined ? "no slot" : `the "${slot}" slot`}, not ${kid.slot === undefined ? "none" : `"${kid.slot}"`}.`,
        `Move "${kid.id}" out first, or use one of these.`,
      );
  }
  const missing = entry.requires?.find((part) => !kids.some((kid) => kid.component === part));
  if (missing)
    return refuse(
      `${component} needs a ${missing} among its children: it is what names it.`,
      `Add a ${missing} to "${node.id}" first, or use one of these.`,
    );
  return;
}

/** Why `edit` leaves the document as it is for this command; nothing when it applies or
 * changes nothing. `path` is relative to the command. Values are checked when it is applied. */
export function refuse(
  doc: Document,
  command: Command,
  options: ReadOptions = {},
): Issue | undefined {
  if (command.type === "undo" || command.type === "redo" || command.type === "load") return;
  const host = options.host === true;
  if (command.type === "data")
    return host
      ? undefined
      : problem("type", "A design holds no data.", "Open it where views are edited.");
  if (command.type === "graft") {
    const issue = malformed(command.nodes, command.root, host);
    if (issue) return issue;
    const top = command.nodes.find((node) => node.id === command.root);
    const at = placement(doc, command.at, undefined, top?.component);
    return at && at !== "same" ? at : undefined;
  }
  if (command.type === "insert") {
    const { component, id, text } = command;
    if (!isComponent(component) && !(host && isHostComponent(component)))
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
  if (command.type === "wrap") return wrapping(doc, command);
  const node = doc.nodes.find((item) => item.id === command.id);
  if (!node)
    return problem("id", `"${command.id}" is not a node.`, "Read the document for its ids.");
  if (command.type === "unwrap") return unwrapping(doc, node);
  if (command.type === "replace") return replacing(doc, node, command);
  if (command.type === "move") {
    const at = placement(doc, command.at, node.id);
    if (at === "same") return;
    if (at) return at;
    return command.at.parent === parentOf(doc, node.id)?.id ? undefined : needed(doc, node);
  }
  if (command.type === "remove" && node.id === doc.root)
    return problem("id", "The root is not removed.", "Remove its children instead.", node.id);
  if (command.type === "remove") return needed(doc, node);
  if (command.type === "layout") return layouting(doc, node, command.layout);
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
    const keys = fieldsOf(node.component, host && isView(doc)).map((field) => field.key);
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
  /**
   * A part that only regroups parts with a place of their own (a menu's group, around items that
   * sit in its content): each of those goes to its own place, so it would start empty and draw
   * nothing. A part that holds itself (a tree's item) is not one.
   */
  const regroups = (entry: Entry) =>
    entry.accepts.length > 0 &&
    entry.accepts.every((name) => {
      const held = catalog[name];
      return (
        name !== entry.name &&
        held.owner === component &&
        !!held.part &&
        (held.parent ?? component) !== entry.name
      );
    });
  let shared: string | undefined;
  for (const name of components) {
    const entry = catalog[name];
    if (placed.has(name) || entry.owner !== component || !entry.part || regroups(entry)) continue;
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

/** The node as `replace` leaves it, the command allowed. */
function replacedNode(
  doc: Document,
  node: DesignNode,
  command: Extract<Command, { type: "replace" }>,
): DesignNode {
  const { component } = command;
  const { fields, flow } = catalog[component];
  const made = makeNode(node.id, component, doc.locale === "zh" ? "zh" : "en");
  // What the new component needs to be valid, under what is written or kept.
  const props: Record<string, Value> = {};
  for (const field of fields) {
    const value = made.props?.[field.key];
    if (field.required && value !== undefined) props[field.key] = value;
  }
  if (command.props) Object.assign(props, command.props);
  else
    for (const field of fields) {
      const value = node.props?.[field.key];
      // Kept where the new component lists the value too: a Stack's `alignItems` "flex-end" is
      // no Grid's, and goes as a layout key the new one refuses does.
      const listed = "enum" in field.type ? field.type.enum : undefined;
      if (value !== undefined && (listed === undefined || listed.some((each) => each === value)))
        props[field.key] = value;
    }
  // Its children stay, or its text; a node that held neither takes the new component's own.
  const children =
    Array.isArray(node.children) && isContainer(component)
      ? node.children
      : typeof node.children === "string" && holdsText(component)
        ? node.children
        : made.children;
  const { props: _props, children: _children, layout: _layout, ...rest } = node;
  const next: DesignNode = { ...rest, component };
  if (Object.keys(props).length) next.props = props;
  if (children !== undefined) next.children = children;
  if (!node.layout) return next;
  // What the new component takes of its layout, where it is, by GenUI's own rules.
  const { layout } = validateLayout(node.layout, {
    component,
    ...(flow ? { container: flow } : {}),
    parent: flowIn(parentOf(doc, node.id)).flow,
  });
  return withLayout(next, layout);
}

export function edit(state: Editor, command: Command): Editor {
  const { doc, selected, past, future } = state;
  const current = { doc, selected };
  const reading: ReadOptions = state.host ? { host: true } : {};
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
          ...reading,
          past: undo ? past.slice(0, -1) : [...past, current],
          future: undo ? [...future, current] : future.slice(0, -1),
        }
      : state;
  }
  const commit = (next: Document, id: string): Editor => {
    const validated = readDocument(next, reading);
    return {
      doc: validated,
      selected: id,
      past: [...past.slice(-79), current],
      future: [],
      ...reading,
    };
  };
  if (command.type === "load") return commit(command.doc, command.doc.root);
  if (refuse(doc, command, reading)) return state;
  if (command.type === "data") {
    const { data, ...rest } = doc;
    if (canonicalJson(command.value) === canonicalJson(data ?? null)) return state;
    const next = command.value === null ? rest : { ...rest, data: command.value as typeof data };
    return commit(next as Document, selected);
  }
  const nodes = new Map(doc.nodes.map((node) => [node.id, node]));
  const result = (id: string) => commit(settle({ ...doc, nodes: [...nodes.values()] }), id);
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
  if (command.type === "wrap") {
    const parent = parentOf(doc, command.ids[0] as string);
    if (!parent) return state;
    let id = command.id;
    for (let serial = 1; id === undefined; serial++) {
      if (!nodes.has(`n${serial}`)) id = `n${serial}`;
    }
    const siblings = childrenOf(parent);
    const wrapped = siblings.filter((child) => command.ids.includes(child));
    const box = {
      ...wrapper(command.layout, wrapped.length, command.columns),
      id,
      children: wrapped,
    };
    for (const child of wrapped) {
      const item = nodes.get(child);
      if (item) nodes.set(child, slotted(item, box.component));
    }
    nodes.set(id, slotted(box, parent.component));
    const first = siblings.indexOf(wrapped[0] as string);
    const children = siblings.flatMap((child, index) =>
      index === first ? [id as string] : wrapped.includes(child) ? [] : [child],
    );
    nodes.set(parent.id, { ...parent, children });
    return result(id);
  }
  const node = nodes.get(command.id);
  if (!node) return state;
  if (command.type === "unwrap") {
    const parent = parentOf(doc, node.id);
    if (!parent) return state;
    const held = childrenOf(node);
    for (const child of held) {
      const item = nodes.get(child);
      if (item) nodes.set(child, slotted(item, parent.component));
    }
    nodes.delete(node.id);
    const children = childrenOf(parent).flatMap((child) => (child === node.id ? held : [child]));
    nodes.set(parent.id, { ...parent, children });
    return result(held[0] ?? parent.id);
  }
  if (command.type === "replace") {
    const replaced = replacedNode(doc, node, command);
    if (canonicalJson(replaced) === canonicalJson(node)) return state;
    nodes.set(node.id, replaced);
    return result(node.id);
  }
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
  } else if (command.type === "layout") {
    const layout = patchLayout(node.layout, command.layout);
    if (canonicalJson(layout ?? null) === canonicalJson(node.layout ?? null)) return state;
    nodes.set(node.id, withLayout(node, layout));
  } else if (command.type === "field") {
    const { field, value } = command;
    if (canonicalJson(value) === canonicalJson(node[field] ?? null)) return state;
    const { [field]: _, ...rest } = node;
    // Checked with the document it makes: the catalog refuses what the component does not take.
    nodes.set(node.id, value === null ? rest : ({ ...rest, [field]: value } as DesignNode));
  } else return state;
  return result(node.id);
}
