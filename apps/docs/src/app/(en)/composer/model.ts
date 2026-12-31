/*
 * What the workbench works out from a document and the catalog: nothing here names a component,
 * a prop or a part; everything comes from the engine's `catalog`.
 */

import {
  apply,
  type Box,
  type Change,
  type Command,
  type Component,
  canPlace,
  catalog,
  childrenOf,
  components,
  createDocument,
  type DesignNode,
  type DesignTheme,
  type Destination,
  type Document,
  type Editor,
  edit,
  exportCode,
  exportIssues,
  HOST_COMPONENTS,
  holdsText,
  type Issue,
  isComponent,
  isContainer,
  type Language,
  type LayerStep,
  type Layout,
  openEditor,
  type PlanNode,
  type Point,
  parentOf,
  type Runtime,
  refuse,
  starter,
  stepLayer,
  subtree,
  takes,
  type Value,
} from "@weiui/composer-engine";
import type { GenDocumentInput } from "@weiui/genui";
import { DEFAULT_VALUES, type ThemeValues } from "../themes/lib/theme-state";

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
export function paletteGroups(host = false): [string, Component[]][] {
  const groups = new Map<string, Component[]>();
  for (const name of components) {
    const { kind } = catalog[name];
    if (kind === "part") continue;
    groups.set(kind, [...(groups.get(kind) ?? []), name]);
  }
  // What only an application's own screen holds, in a group of its own.
  if (host)
    groups.set(
      "host",
      HOST_COMPONENTS.filter((name) => catalog[name].kind !== "part"),
    );
  return [...groups];
}

/* The playground: the Composer on one component (`/playground?component=…`). */

/** The component the playground opens when the address names none, or none it offers. */
export const SOLO_DEFAULT: Component = "Button";

let soloOffer: [string, Component[]][] | undefined;
/** The palette's names a blank design's root takes on their own, by kind: what the playground
 * offers. A component that works only inside another (a tab, a menu item) is not among them. */
export function soloGroups(): [string, Component[]][] {
  if (soloOffer) return soloOffer;
  const blank = createDocument("en", "blank");
  const at = { parent: blank.root, index: 0 };
  soloOffer = paletteGroups()
    .map(([kind, names]): [string, Component[]] => [
      kind,
      names.filter((name) => canPlace(blank, at, undefined, name)),
    ])
    .filter(([, names]) => names.length > 0);
  return soloOffer;
}

/** The component a `component` parameter names, in any case; the default, with the name it did not
 * know, when it names none the playground offers. */
export function soloChoice(name: string | null | undefined): {
  component: Component;
  unknown?: string;
} {
  const offered = soloGroups().flatMap(([, names]) => names);
  const wanted = name?.trim().toLowerCase();
  const found = wanted ? offered.find((each) => each.toLowerCase() === wanted) : undefined;
  if (found) return { component: found };
  const fallback = offered.includes(SOLO_DEFAULT) ? SOLO_DEFAULT : (offered[0] ?? SOLO_DEFAULT);
  return name?.trim() ? { component: fallback, unknown: name.trim() } : { component: fallback };
}

/**
 * A blank design holding `component` as the palette adds it (its starter: its parts, what it must
 * hold), the component selected. With `history`, adding it is a step that can be undone; without,
 * the design starts there. Nothing when the engine refuses it.
 */
export function startWith(
  component: Component,
  locale: Language,
  history = true,
): Editor | undefined {
  const blank = openEditor(createDocument(locale, "blank"), { host: true });
  const commands = starter(blank.doc, component, { parent: blank.doc.root, index: 0 }, locale);
  const result = apply(blank, commands);
  if (!result.ok) return undefined;
  const editor = history ? result.editor : openEditor(result.editor.doc, { host: true });
  const id = firstAdded(commands);
  return id ? edit(editor, { type: "select", id }) : editor;
}

/** What the playground's code is of: the one node the root holds, without the root around it; the
 * whole plan when the root holds more than one, text, or a slot. */
export function ownPlan(plan: PlanNode): PlanNode {
  const [only] = plan.children;
  return plan.children.length === 1 && typeof only === "object" && !plan.slots ? only : plan;
}

/** The node parts or slot fillers can be added inside: the selection, or the nearest ancestor
 * that takes some; with what it takes and the slot each fills. A component that works only inside
 * another (its catalog `parent`) is offered there as its parts are. */
export function contextual(
  doc: Document,
  selected: string,
): { host: DesignNode; items: { component: Component; slot?: string }[] } | undefined {
  const node = nodeOf(doc, selected);
  for (const host of node ? [node, ...ancestry(doc, selected)] : []) {
    const entry = catalog[host.component];
    const items: { component: Component; slot?: string }[] = [...components, ...HOST_COMPONENTS]
      .filter(
        (name) =>
          (catalog[name].kind === "part" || catalog[name].parent !== undefined) &&
          takes(host.component, name),
      )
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
 * (the panel of a tab, the item of an accordion); every node on the way, itself included, whose
 * `state` is a boolean `open` starts open (an overlay, a submenu). The same document when nothing
 * would change.
 */
export function revealed(doc: Document, id: string): Document {
  const node = nodeOf(doc, id);
  if (!node) return doc;
  const chain = [node, ...ancestry(doc, id)];
  const changes = new Map<string, Record<string, Value>>();
  chain.forEach((item, index) => {
    const entry = catalog[item.component];
    const own = entry.fields.find((field) => field.key === entry.state);
    if (own?.key === "open" && own.type.type === "boolean" && item.props?.open !== true)
      changes.set(item.id, { ...(changes.get(item.id) ?? item.props), open: true });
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

const drawn = (rect: Box) => rect.right - rect.left > 0 && rect.bottom - rect.top > 0;
const union = (a: Box | undefined, b: Box | undefined): Box | undefined =>
  !a
    ? b
    : !b
      ? a
      : {
          left: Math.min(a.left, b.left),
          top: Math.min(a.top, b.top),
          right: Math.max(a.right, b.right),
          bottom: Math.max(a.bottom, b.bottom),
        };

/** What an element draws: its own box, or for an element that generates none (`display:
 * contents`) the union of what its children draw, through nested ones too. */
function drawnBox(element: Element): Box | undefined {
  const rect = element.getBoundingClientRect();
  if (drawn(rect)) return rect;
  if (getComputedStyle(element).display !== "contents") return undefined;
  let box: Box | undefined;
  for (const child of element.childNodes) {
    if (child instanceof Element) box = union(box, drawnBox(child));
    else if (child.nodeType === 3 && child.textContent?.trim()) {
      const range = element.ownerDocument.createRange();
      range.selectNodeContents(child);
      const text = range.getBoundingClientRect();
      if (drawn(text)) box = union(box, text);
    }
  }
  return box;
}

/** Every rendered node's outermost box, in viewport pixels; a node drawn with no size has none. */
export function measureBoxes(container: ParentNode): Map<string, Box> {
  const boxes = new Map<string, Box>();
  for (const element of container.querySelectorAll<HTMLElement>("[data-genui-node]")) {
    const id = element.dataset.genuiNode;
    if (!id || boxes.has(id)) continue;
    // A collapsed panel keeps its width with no height: not visible either.
    const box = drawnBox(element);
    if (box) boxes.set(id, box);
  }
  return boxes;
}

/** The elements an element draws with: itself, or through `display: contents` its children. */
function drawers(element: Element): Element[] {
  if (getComputedStyle(element).display !== "contents") return [element];
  return [...element.children].flatMap(drawers);
}

/**
 * Whether the node holds something: child nodes, or words where the catalog says its children
 * may be text (a Text, a Label, a Button). A node that holds words is not empty although it can
 * also hold nodes, and is drawn as its runtime draws it.
 */
export const holdsContent = (node: DesignNode): boolean =>
  childrenOf(node).length > 0 || (holdsText(node.component) && !!textOf(node));

/**
 * Elements of nodes that hold no child node and draw less than a target although they are shown
 * (an empty container with no height, or a hairline; any node that draws nothing in one direction,
 * such as a toast region with no toast yet): the canvas gives them a minimum target. Not one
 * inside something hidden or collapsed, which stays out of sight.
 */
export function emptyTargets(doc: Document, container: ParentNode): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const element of container.querySelectorAll<HTMLElement>("[data-genui-node]")) {
    const node = nodeOf(doc, element.dataset.genuiNode ?? "");
    if (!node || childrenOf(node).length) continue;
    // An empty container is a target smaller than 44 px; a node with words (or one that holds no
    // nodes) only when it draws nothing in one direction.
    const container = isContainer(node.component) && !holdsContent(node);
    // A box-less element that holds nothing (a Portal, a provider) is its own target.
    const own = drawers(element);
    for (const drawer of own.length ? own : [element]) {
      if (!(drawer instanceof HTMLElement) || drawer.hasAttribute("data-wc-empty")) continue;
      const style = getComputedStyle(drawer);
      if (style.display === "contents") {
        if (!drawer.closest("[hidden]")) found.push(drawer);
        continue;
      }
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (typeof drawer.checkVisibility === "function" && !drawer.checkVisibility()) continue;
      const rect = drawer.getBoundingClientRect();
      // Collapsed both ways means hidden by its owner, unless it is an inline element.
      if (rect.width === 0 && rect.height === 0 && !style.display.startsWith("inline")) continue;
      if (container ? rect.width < 44 || rect.height < 44 : !rect.width || !rect.height)
        found.push(drawer);
    }
  }
  return found;
}

/**
 * Components (not parts) that draw no element at all while their parent does: a closed command
 * palette has no trigger and renders nothing. Each comes with where a stand-in goes: before the
 * element of the next sibling that is drawn, else after the previous one, else in the parent.
 * Parts are left out: a closed overlay's content is reached through its trigger.
 */
export function undrawn(
  doc: Document,
  container: ParentNode,
): { id: string; into: Node; before: Node | null }[] {
  const drawn = new Map<string, HTMLElement>();
  for (const element of container.querySelectorAll<HTMLElement>("[data-genui-node]"))
    drawn.set(element.dataset.genuiNode ?? "", element);
  const found: { id: string; into: Node; before: Node | null }[] = [];
  for (const parent of doc.nodes) {
    const host = drawn.get(parent.id);
    if (!host || (typeof host.checkVisibility === "function" && !host.checkVisibility())) continue;
    const children = childrenOf(parent);
    children.forEach((id, index) => {
      const node = nodeOf(doc, id);
      if (!node || drawn.has(id) || catalog[node.component].part) return;
      const next = children
        .slice(index + 1)
        .map((key) => drawn.get(key))
        .find(Boolean);
      const previous = children
        .slice(0, index)
        .map((key) => drawn.get(key))
        .filter(Boolean)
        .at(-1);
      const into = next?.parentNode ?? previous?.parentNode ?? host;
      found.push({ id, into, before: next ?? previous?.nextSibling ?? null });
    });
  }
  return found;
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

/** The line a drop at `at` draws: midway between the child it follows and the one it goes before
 * (with the distance to each), at the edge of the only one, or the whole parent when it has no
 * drawn children. */
export function dropLine(
  doc: Document,
  boxes: ReadonlyMap<string, Box>,
  at: Destination,
  rtl: boolean,
): { box: Box; line?: Box; gaps?: { previous: number; next: number } } | undefined {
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
    const from = after ? endEdge(after) : undefined;
    const to = before ? startEdge(before) : undefined;
    const x = from !== undefined && to !== undefined ? (from + to) / 2 : (to ?? from ?? 0);
    return {
      box,
      line: { left: x - t / 2, right: x + t / 2, top: one.top, bottom: one.bottom },
      ...(from !== undefined && to !== undefined
        ? { gaps: { previous: Math.abs(x - from), next: Math.abs(to - x) } }
        : {}),
    };
  }
  const from = after?.bottom;
  const to = before?.top;
  const y = from !== undefined && to !== undefined ? (from + to) / 2 : (to ?? from ?? 0);
  return {
    box,
    line: { left: one.left, right: one.right, top: y - t / 2, bottom: y + t / 2 },
    ...(from !== undefined && to !== undefined
      ? { gaps: { previous: Math.abs(y - from), next: Math.abs(to - y) } }
      : {}),
  };
}

/** Every node in document order, depth first from the root. */
export function order(doc: Document): string[] {
  const out: string[] = [];
  const walk = (id: string) => {
    const node = nodeOf(doc, id);
    if (!node || out.includes(id)) return;
    out.push(id);
    for (const child of childrenOf(node)) walk(child);
  };
  walk(doc.root);
  return out;
}

/** The nodes of a selection that no other selected node holds, in document order. */
export function topmost(doc: Document, ids: readonly string[]): string[] {
  const set = new Set(ids);
  return order(doc).filter(
    (id) => set.has(id) && !ancestry(doc, id).some((node) => set.has(node.id)),
  );
}

/** A selection with `id` added as the one the inspector shows, or taken out when it is in. */
export function toggled(selection: readonly string[], id: string): string[] {
  return selection.includes(id)
    ? selection.filter((each) => each !== id)
    : [id, ...selection.filter((each) => each !== id)];
}

/** From the selection's first node to `id`: the siblings between them when they share a parent,
 * otherwise `id` added; `id` becomes the one the inspector shows. */
export function extended(doc: Document, selection: readonly string[], id: string): string[] {
  const anchor = selection.at(-1) ?? id;
  const parent = parentOf(doc, id);
  if (parent && anchor !== id && parentOf(doc, anchor)?.id === parent.id) {
    const ids = childrenOf(parent);
    const [a, b] = [ids.indexOf(anchor), ids.indexOf(id)];
    const span = ids.slice(Math.min(a, b), Math.max(a, b) + 1);
    return [id, ...span.filter((each) => each !== id && each !== anchor), anchor];
  }
  return [id, ...selection.filter((each) => each !== id)];
}

/** The children of the node's parent; for the root, its own children. */
export function siblingsOf(doc: Document, id: string): string[] {
  const parent = parentOf(doc, id);
  const node = nodeOf(doc, id);
  return parent ? childrenOf(parent) : node ? childrenOf(node) : [];
}

/** Removing the selection, as one batch: each top node once. */
export const removeAll = (doc: Document, ids: readonly string[]): Command[] =>
  topmost(doc, withoutRoot(doc, ids)).map((id) => ({ type: "remove", id }));

/** The root is never removed, copied or duplicated: what is under it may be. */
const withoutRoot = (doc: Document, ids: readonly string[]) => ids.filter((id) => id !== doc.root);

/** What to select once the selection is removed: a sibling that stays, or the parent. */
export function afterRemoval(doc: Document, ids: readonly string[]): string | undefined {
  const gone = topmost(doc, withoutRoot(doc, ids));
  const first = gone[0];
  const parent = first ? parentOf(doc, first) : undefined;
  if (!first || !parent) return undefined;
  const siblings = childrenOf(parent);
  const last = Math.max(...gone.map((id) => siblings.indexOf(id)));
  const stays = (id: string) => !gone.includes(id);
  return (
    siblings.slice(last + 1).find(stays) ??
    siblings.slice(0, siblings.indexOf(first)).reverse().find(stays) ??
    parent.id
  );
}

/** Moving the selection to `at`, as one batch: the top nodes in document order, side by side. */
export function moveAll(doc: Document, ids: readonly string[], at: Destination): Command[] {
  let scratch = openEditor(doc, { host: true });
  let previous: string | undefined;
  const out: Command[] = [];
  for (const id of topmost(doc, ids)) {
    const host = nodeOf(scratch.doc, at.parent);
    const index =
      previous !== undefined && host ? childrenOf(host).indexOf(previous) + 1 : at.index;
    const command: Command = { type: "move", id, at: { parent: at.parent, index } };
    out.push(command);
    scratch = edit(scratch, command);
    previous = id;
  }
  return out;
}

/** Alt + an arrow for several nodes: the step of the first one (the last one going next), and
 * the others follow it. */
export function stepAll(
  doc: Document,
  ids: readonly string[],
  direction: LayerStep,
): Command[] | undefined {
  const top = topmost(doc, ids);
  const edge = direction === "next" ? top.at(-1) : top[0];
  if (!edge) return undefined;
  const command = stepLayer({ doc, selected: edge }, direction, true);
  if (command?.type !== "move") return undefined;
  return moveAll(doc, top, command.at);
}

/** A copy of each top node right after it, as one batch. */
export function duplicateAll(doc: Document, ids: readonly string[]): Command[] {
  return topmost(doc, withoutRoot(doc, ids))
    .reverse()
    .flatMap((id): Command[] => {
      const parent = parentOf(doc, id);
      if (!parent) return [];
      const index = childrenOf(parent).indexOf(id) + 1;
      return [
        { type: "graft", at: { parent: parent.id, index }, root: id, nodes: subtree(doc, id) },
      ];
    });
}

/** What the clipboard holds of a design: a marker, so other text is never pasted as one. */
export const CLIP_MARK = "weiui-composer/subtrees";
export interface Clip {
  root: string;
  nodes: DesignNode[];
}

/** The selection's subtrees as clipboard text. */
export function clipOf(doc: Document, ids: readonly string[]): string {
  const items = topmost(doc, withoutRoot(doc, ids)).map((root) => ({
    root,
    nodes: subtree(doc, root),
  }));
  return JSON.stringify({ format: CLIP_MARK, items });
}

/** The subtrees clipboard text holds, or nothing when it is not a design's. */
export function readClip(text: string): Clip[] | undefined {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof data !== "object" || data === null) return undefined;
  const { format, items } = data as { format?: unknown; items?: unknown };
  if (format !== CLIP_MARK || !Array.isArray(items) || !items.length) return undefined;
  const valid = items.every(
    (item: { root?: unknown; nodes?: unknown }) =>
      typeof item?.root === "string" &&
      Array.isArray(item.nodes) &&
      item.nodes.some(
        (node: { id?: unknown; component?: unknown }) =>
          node?.id === item.root &&
          typeof node.component === "string" &&
          isComponent(node.component),
      ),
  );
  return valid ? (items as Clip[]) : undefined;
}

/** Where pasted subtrees go: into the selection when it takes the first, otherwise after it. */
export function pasteAt(doc: Document, selected: string, items: readonly Clip[]): Command[] {
  const node = nodeOf(doc, selected);
  const first = items[0];
  const top = first?.nodes.find((each) => each.id === first.root)?.component;
  if (!node || !top) return [];
  const into = { parent: node.id, index: childrenOf(node).length };
  const parent = parentOf(doc, selected);
  const at =
    canPlace(doc, into, undefined, top) || !parent
      ? into
      : { parent: parent.id, index: childrenOf(parent).indexOf(selected) + 1 };
  return items.map((item, index) => ({
    type: "graft",
    at: { parent: at.parent, index: at.index + index },
    root: item.root,
    nodes: item.nodes,
  }));
}

/** The top nodes a batch added (the roots of grafts and inserts), in the order they were added. */
export function addedRoots(changes: readonly Change[]): string[] {
  const added = changes.filter((change) => change.type === "added");
  const ids = new Set(added.map((change) => change.id));
  return added
    .filter((change) => change.type === "added" && !(change.parent && ids.has(change.parent)))
    .map((change) => change.id);
}

/** The nodes a change list names that the document still has, to outline them. */
export function changedNodes(doc: Document, changes: readonly Change[]): string[] {
  const ids = changes.flatMap((change) =>
    change.type === "removed" || change.type === "document" ? [] : [change.id],
  );
  return [...new Set(ids)].filter((id) => nodeOf(doc, id));
}

/** The top nodes whose boxes lie wholly inside a marquee, the root aside. */
export function inMarquee(doc: Document, boxes: ReadonlyMap<string, Box>, area: Box): string[] {
  const inside = [...boxes]
    .filter(
      ([id, box]) =>
        id !== doc.root &&
        box.left >= area.left &&
        box.right <= area.right &&
        box.top >= area.top &&
        box.bottom <= area.bottom,
    )
    .map(([id]) => id);
  return topmost(doc, inside);
}

/** A translated component index's entries (`- [Name](/docs/…) —— summary`), by component name. */
export function summariesFrom(markdown: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of markdown.matchAll(
    /^\s*[-*]\s+\[([A-Za-z][\w.]*)\]\([^)]*\)\s*(?:——|—|-)\s*(.+?)\s*$/gm,
  )) {
    const [, name, summary] = match;
    if (name && summary && isComponent(name) && !out[name]) out[name] = summary;
  }
  return out;
}

/** How the design surface is shown; none of it is part of the document. */
export interface View {
  /** 0.25 to 4. */
  zoom: number;
  /** CSS pixels of the design's width, or as wide as the board. */
  width: number | "fit";
  theme: "light" | "dark";
  dir: "ltr" | "rtl";
  /** The densities the design system switches at run time: `data-wui-density`. */
  density: "comfortable" | "compact";
}
export const ZOOM = { min: 0.25, max: 4 } as const;
export const clampZoom = (zoom: number) =>
  Math.round(Math.min(ZOOM.max, Math.max(ZOOM.min, zoom)) * 100) / 100;
/** The next zoom step up or down: 25, 50, 75, 100, 125, 150, 200, 300, 400 %. */
export function zoomStep(zoom: number, up: boolean): number {
  const steps = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
  const next = up
    ? steps.find((step) => step > zoom + 0.001)
    : steps.findLast((step) => step < zoom - 0.001);
  return next ?? (up ? ZOOM.max : ZOOM.min);
}
export const WIDTH = { min: 240, max: 2560 } as const;

/** Whether keys typed there edit text, so the field's own undo, copy and paste apply. */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  if (target.closest("textarea")) return true;
  const input = target.closest("input");
  return (
    !!input &&
    !["checkbox", "radio", "range", "button", "submit", "reset", "color", "file", "image"].includes(
      input.type,
    )
  );
}

/** The node a starter's batch adds first, whether it is inserted or grafted: what gets selected. */
export function firstAdded(commands: readonly Command[]): string | undefined {
  const first = commands[0];
  if (first?.type === "insert") return first.id;
  return first?.type === "graft" ? first.root : undefined;
}

/** The theme form's values for a design's theme: what the theme leaves out is the default. */
export function themeValuesOf(theme: DesignTheme | undefined): ThemeValues {
  if (!theme) return DEFAULT_VALUES;
  const { brand, neutral, radius, density, fonts } = theme;
  return {
    ...DEFAULT_VALUES,
    brand,
    ...(neutral === undefined ? {} : { neutral }),
    ...(radius === undefined ? {} : { radius: String(radius) }),
    ...(density === undefined ? {} : { density }),
    ...(fonts?.sans === undefined ? {} : { sans: fonts.sans }),
    ...(fonts?.mono === undefined ? {} : { mono: fonts.mono }),
    ...(fonts?.display === undefined ? {} : { display: fonts.display }),
  };
}

/** A file name for a design: its name without what file systems refuse, `design` when nothing is left. */
export function fileNameOf(name: string): string {
  const safe = Array.from(name, (char) => (char < " " ? "-" : char))
    .join("")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/^[\s.-]+|[\s.-]+$/g, "")
    .slice(0, 80);
  return `${safe || "design"}.json`;
}

/** The code for a design in `runtime`, or what keeps it from being exported there. */
export function codeFor(
  plan: PlanNode,
  runtime: Runtime,
): { code: string; issues?: undefined } | { code?: undefined; issues: Issue[] } {
  const issues = exportIssues(plan, runtime);
  return issues.length ? { issues } : { code: exportCode(plan, runtime) };
}

/** The code of a view, as GenUI's compiler prints it; the compiler comes when it is asked for. */
export async function viewCodeFor(
  doc: Document,
  name: string,
  runtime: Runtime,
): Promise<{ code?: string; issues?: Issue[] }> {
  const { compileView } = await import("@weiui/genui/compile");
  const words = name.match(/[A-Za-z][A-Za-z0-9]*/g) ?? [];
  const component = words.map((word) => `${word[0]?.toUpperCase()}${word.slice(1)}`).join("");
  const made = compileView(doc as unknown as GenDocumentInput, {
    name: component || "View",
    target: runtime,
  });
  const issues = made.issues.filter((issue) => issue.severity === "error") as Issue[];
  return issues.length ? { issues } : { code: made.code };
}

/** An ecosystem integration the canvas loads only for a design that holds its component. */
export type Integration = "editor" | "data-table" | "chart";
const INTEGRATIONS: Readonly<Record<string, Integration>> = {
  Editor: "editor",
  DataTable: "data-table",
  Chart: "chart",
};

/** Which integrations the document needs drawn: each heavy one is loaded when it holds its component. */
export function integrationsOf(doc: Document): Integration[] {
  const needed = new Set<Integration>();
  for (const node of doc.nodes) {
    const integration = INTEGRATIONS[node.component];
    if (integration) needed.add(integration);
  }
  return [...needed].sort();
}

/* Placing in two dimensions: which container takes a drop, where in it, or beside what. */

/** A container made to hold nodes (not text) that holds none: it shows it takes a drop. */
export const isEmptyContainer = (node: DesignNode): boolean => {
  const kind = catalog[node.component].children;
  return (kind === "nodes" || kind === "node") && !childrenOf(node).length;
};

/**
 * How a container lays out its children: read off its computed style, so no name is needed. A
 * reversed flex line draws its children in the opposite order to the document's.
 */
export type Flow = "row" | "column" | "grid" | "row-reverse" | "column-reverse";

/** The axis a flow runs along, reversed or not. */
export const axisOf = (flow: Flow): "row" | "column" | "grid" =>
  flow === "row-reverse" ? "row" : flow === "column-reverse" ? "column" : flow;

/** Each drawn node's flow: a grid, a flex row or column (reversed or not, wrapping or not), else a column. */
export function measureFlows(container: ParentNode): Map<string, Flow> {
  const flows = new Map<string, Flow>();
  for (const element of container.querySelectorAll<HTMLElement>("[data-genui-node]")) {
    const id = element.dataset.genuiNode;
    if (!id || flows.has(id)) continue;
    const style = getComputedStyle(element);
    const direction = style.flexDirection;
    flows.set(
      id,
      style.display.endsWith("grid")
        ? "grid"
        : style.display.endsWith("flex") &&
            (direction === "row" || direction === "row-reverse" || direction === "column-reverse")
          ? direction
          : "column",
    );
  }
  return flows;
}

/** Within this many pixels of a container's edge, a drop goes beside it rather than into it. */
export const BAND = 8;

/** What a drop does: go into a container at a slot (with the line drawn there), or go beside a
 * node, which a new row or column takes together with it. */
export type Placement =
  | { kind: "insert"; at: Destination; line?: Box; gaps?: { previous: number; next: number } }
  | {
      kind: "beside";
      /** The node the new row or column wraps, and where it is. */
      node: string;
      layout: "row" | "column";
      /** 0: the dropped thing goes first in the new container; 1: after the node. */
      side: 0 | 1;
      /** The part of the node's box the dropped thing will take. */
      half: Box;
    };
export interface DropTarget {
  /** The container outlined and named: the one that takes the drop, or the node's parent. */
  container: string;
  placement: Placement;
}
export interface DropFound {
  target?: DropTarget;
  /** The deepest container under the pointer that would not take it, with the engine's reason. */
  refused?: { id: string; issue: Issue };
}
export interface DropSource {
  /** The node dragged (the others of a selection follow it). */
  moving?: string;
  /** Or the component a palette entry adds. */
  adding?: Component;
}

const contains = (box: Box, point: Point) =>
  point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;

/** Children in visual lines: a line is a run of children side by side (overlapping in height);
 * in a column every child is a line of its own. */
function linesOf(
  kids: readonly { id: string; index: number; rect: Box }[],
  flow: "row" | "column" | "grid",
): { id: string; index: number; rect: Box }[][] {
  const lines: { id: string; index: number; rect: Box }[][] = [];
  for (const kid of kids) {
    const line = lines.at(-1);
    const last = line?.at(-1);
    const overlap = last
      ? Math.min(last.rect.bottom, kid.rect.bottom) - Math.max(last.rect.top, kid.rect.top)
      : 0;
    if (line && flow !== "column" && overlap > 4) line.push(kid);
    else lines.push([kid]);
  }
  return lines;
}

/**
 * The slot under the point among a container's drawn children, from their boxes rather than the
 * document's order alone: the visual line (a row of a grid or of a wrapping row) the point is in or
 * nearest to, then the place along it, between the children as they are drawn. With the line to
 * draw there and the space on each side. In a reversed flow the child drawn first is the last in
 * the document, so the slot between two drawn neighbours is counted from the other one.
 */
export function insertion(
  kids: readonly { id: string; index: number; rect: Box }[],
  count: number,
  point: Point,
  flow: Flow,
  rtl: boolean,
): { index: number; line?: Box; gaps?: { previous: number; next: number } } {
  const axis = axisOf(flow);
  const reverse = axis !== flow;
  const lines = linesOf(kids, axis);
  if (!lines.length) return { index: count };
  const band = (line: { rect: Box }[]) => ({
    top: Math.min(...line.map((kid) => kid.rect.top)),
    bottom: Math.max(...line.map((kid) => kid.rect.bottom)),
  });
  const distance = (line: { rect: Box }[]) => {
    const { top, bottom } = band(line);
    return point.y < top ? top - point.y : point.y > bottom ? point.y - bottom : 0;
  };
  const t = 3;
  // Along a column, or a grid of one column: the line is across, above or below the child.
  if (
    axis === "column" ||
    (axis === "grid" && lines.length > 1 && lines.every((line) => line.length === 1))
  ) {
    const drawn = [...lines].sort((a, b) => band(a).top - band(b).top);
    const chosen = drawn.reduce((best, line) => (distance(line) < distance(best) ? line : best));
    const at = drawn.indexOf(chosen);
    const kid = chosen[0] as { index: number; rect: Box };
    const before = point.y < (kid.rect.top + kid.rect.bottom) / 2;
    const neighbour = drawn[before ? at - 1 : at + 1]?.[0]?.rect;
    const edge = before ? kid.rect.top : kid.rect.bottom;
    const other = neighbour ? (before ? neighbour.bottom : neighbour.top) : undefined;
    const y = other === undefined ? edge : (edge + other) / 2;
    return {
      index: before !== reverse ? kid.index : kid.index + 1,
      line: { left: kid.rect.left, right: kid.rect.right, top: y - t / 2, bottom: y + t / 2 },
      ...(other === undefined
        ? {}
        : {
            gaps: {
              previous: Math.abs(y - (before ? other : edge)),
              next: Math.abs((before ? edge : other) - y),
            },
          }),
    };
  }
  const chosen = lines.reduce((best, line) => (distance(line) < distance(best) ? line : best));
  const startOf = (b: Box) => (rtl ? b.right : b.left);
  const endOf = (b: Box) => (rtl ? b.left : b.right);
  // The line's children as drawn, from the inline start.
  const drawn = [...chosen].sort((a, b) =>
    rtl ? b.rect.right - a.rect.right : a.rect.left - b.rect.left,
  );
  const next = drawn.findIndex((kid) => {
    const middle = (kid.rect.left + kid.rect.right) / 2;
    return rtl ? point.x > middle : point.x < middle;
  });
  const after = next === -1 ? drawn.at(-1) : drawn[next - 1];
  const before = next === -1 ? undefined : drawn[next];
  const index = reverse
    ? after
      ? after.index
      : (before as { index: number }).index + 1
    : before
      ? before.index
      : (after as { index: number }).index + 1;
  const from = after ? endOf(after.rect) : undefined;
  const to = before ? startOf(before.rect) : undefined;
  const x = from !== undefined && to !== undefined ? (from + to) / 2 : (to ?? from ?? 0);
  const { top, bottom } = band(chosen);
  return {
    index,
    line: { left: x - t / 2, right: x + t / 2, top, bottom },
    ...(from !== undefined && to !== undefined
      ? { gaps: { previous: Math.abs(x - from), next: Math.abs(to - x) } }
      : {}),
  };
}

/** The engine's reason a container does not take the dragged thing at its end. */
export function whyNot(doc: Document, id: string, source: DropSource): Issue | undefined {
  const node = nodeOf(doc, id);
  if (!node) return undefined;
  const at = { parent: id, index: childrenOf(node).length };
  return source.moving
    ? refuse(doc, { type: "move", id: source.moving, at })
    : source.adding
      ? refuse(doc, { type: "insert", component: source.adding, at })
      : undefined;
}

/** A node id the document does not have yet, as the engine names them. */
export function freshId(doc: Document): string {
  for (let serial = 1; ; serial++) {
    const id = `n${serial}`;
    if (!nodeOf(doc, id)) return id;
  }
}

/** The new row or column a drop beside `node` makes, and the slot in it the dropped thing takes. */
function besideWrap(
  doc: Document,
  node: string,
  layout: "row" | "column",
  side: 0 | 1,
): { wrap: Command; at: Destination } {
  const id = freshId(doc);
  return { wrap: { type: "wrap", ids: [node], layout, id }, at: { parent: id, index: side } };
}

/** Whether a drop beside `node` can be done: the wrap, then the move or insert into it. */
function besideFits(
  doc: Document,
  node: string,
  layout: "row" | "column",
  side: 0 | 1,
  source: DropSource,
): boolean {
  const { wrap, at } = besideWrap(doc, node, layout, side);
  if (refuse(doc, wrap)) return false;
  const after = edit(openEditor(doc, { host: true }), wrap).doc;
  return canPlace(after, at, source.moving, source.adding);
}

/**
 * Where a drop at `point` goes. The deepest container under the point that takes the dragged
 * thing wins; within `BAND` pixels of a nested container's edge the drop stays in the container
 * around it, beside that one. Over a child's edge across its parent's flow (the left or right of
 * something in a column, the top or bottom of something in a row: a quarter of a leaf, `BAND` of a
 * container) the drop goes beside it, in a new row or column. Elsewhere it is a slot between the
 * children, read off their boxes. All geometry in the same pixels as `boxes`.
 */
export function placeDrop(
  doc: Document,
  boxes: ReadonlyMap<string, Box>,
  flows: ReadonlyMap<string, Flow>,
  point: Point,
  source: DropSource,
  rtl = false,
): DropFound {
  const moving = source.moving;
  const excluded = (id: string) => moving !== undefined && within(doc, id, moving);
  const visit = (id: string): DropFound | undefined => {
    const node = nodeOf(doc, id);
    const box = boxes.get(id);
    if (!node || !isContainer(node.component) || !box || !contains(box, point) || excluded(id))
      return undefined;
    const ids = childrenOf(node);
    const kids = ids.flatMap((child, index) => {
      const rect = boxes.get(child);
      return rect ? [{ id: child, index, rect }] : [];
    });
    const flow = flows.get(id) ?? "column";
    let refused: DropFound["refused"];
    const under = kids.filter((kid) => !excluded(kid.id) && contains(kid.rect, point)).at(-1);
    if (under) {
      const child = nodeOf(doc, under.id);
      const nested = !!child && isContainer(child.component) && typeof child.children !== "string";
      // Copied: a measured box is a DOMRect, whose sides do not spread.
      const rect: Box = {
        left: under.rect.left,
        top: under.rect.top,
        right: under.rect.right,
        bottom: under.rect.bottom,
      };
      const dx = Math.min(point.x - rect.left, rect.right - point.x);
      const dy = Math.min(point.y - rect.top, rect.bottom - point.y);
      if (nested && dx > BAND && dy > BAND) {
        const inner = visit(under.id);
        if (inner?.target) return inner;
        refused = inner?.refused;
      }
      // Beside it, across the flow: a new row in a column, a new column in a row.
      if (axisOf(flow) !== "grid") {
        const across = axisOf(flow) === "column";
        const size = across ? rect.right - rect.left : rect.bottom - rect.top;
        const zone = nested ? BAND : Math.max(BAND, size / 4);
        const offset = across ? point.x - rect.left : point.y - rect.top;
        const near = offset <= zone ? "start" : offset >= size - zone ? "end" : undefined;
        if (near) {
          const layout = across ? "row" : "column";
          // Left is the start of a row unless the design runs right to left.
          const first = across && rtl ? near === "end" : near === "start";
          const side: 0 | 1 = first ? 0 : 1;
          if (besideFits(doc, under.id, layout, side, source)) {
            const middleX = (rect.left + rect.right) / 2;
            const middleY = (rect.top + rect.bottom) / 2;
            const half: Box = across
              ? near === "start"
                ? { ...rect, right: middleX }
                : { ...rect, left: middleX }
              : near === "start"
                ? { ...rect, bottom: middleY }
                : { ...rect, top: middleY };
            return {
              target: {
                container: id,
                placement: { kind: "beside", node: under.id, layout, side, half },
              },
              ...(refused ? { refused } : {}),
            };
          }
        }
      }
    }
    const { index, line, gaps } = insertion(kids, ids.length, point, flow, rtl);
    const at = { parent: id, index };
    const own = moving === undefined ? -1 : ids.indexOf(moving);
    const same = own !== -1 && (index === own || index === own + 1);
    if (same || canPlace(doc, at, moving, source.adding))
      return {
        target: {
          container: id,
          placement: { kind: "insert", at, ...(line ? { line } : {}), ...(gaps ? { gaps } : {}) },
        },
        ...(refused ? { refused } : {}),
      };
    const issue = whyNot(doc, id, source);
    return { refused: refused ?? (issue ? { id, issue } : undefined) };
  };
  return visit(doc.root) ?? {};
}

/**
 * The batch a drop is, one step of the history: a move of the dragged node (with the rest of the
 * selection, side by side) or the palette component's starter; beside a node, the wrap that makes
 * the new row or column first.
 */
export function dropCommands(
  doc: Document,
  placement: Placement,
  source: DropSource,
  selection: readonly string[],
  locale: Language,
): Command[] {
  let base = doc;
  let at: Destination;
  const out: Command[] = [];
  if (placement.kind === "beside") {
    const made = besideWrap(doc, placement.node, placement.layout, placement.side);
    out.push(made.wrap);
    base = edit(openEditor(doc, { host: true }), made.wrap).doc;
    at = made.at;
  } else at = placement.at;
  if (source.moving) {
    const group = selection.length > 1 && selection.includes(source.moving);
    out.push(
      ...(group
        ? moveAll(base, selection, at)
        : [{ type: "move", id: source.moving, at } as const]),
    );
  } else if (source.adding) out.push(...starter(base, source.adding, at, locale));
  return out;
}

/** Wrapping the selection: its top nodes, the root aside, in a new row, column or grid. */
export function wrapCommand(
  doc: Document,
  ids: readonly string[],
  layout: Layout,
): Command | undefined {
  const top = topmost(doc, withoutRoot(doc, ids));
  return top.length ? { type: "wrap", ids: top, layout } : undefined;
}

/** Moving the selection into the container just after it, at its start (Alt + Shift + →). */
export function enterNext(doc: Document, ids: readonly string[]): Command[] | undefined {
  const top = topmost(doc, withoutRoot(doc, ids));
  const last = top.at(-1);
  const parent = last ? parentOf(doc, last) : undefined;
  if (!last || !parent) return undefined;
  const siblings = childrenOf(parent);
  const next = nodeOf(doc, siblings[siblings.indexOf(last) + 1] ?? "");
  if (!next || !isContainer(next.component)) return undefined;
  const at = { parent: next.id, index: 0 };
  return canPlace(doc, at, top[0]) ? moveAll(doc, top, at) : undefined;
}

/* The workbench's own motion: nothing here is written to the document. */

/** A duration token's value in milliseconds ("180ms", "0.26s"); 0 when it is none. */
export function durationOf(value: string): number {
  const match = /^\s*([\d.]+)\s*(ms|s)\s*$/.exec(value);
  if (!match) return 0;
  const amount = Number(match[1]);
  return Number.isFinite(amount) ? amount * (match[2] === "s" ? 1000 : 1) : 0;
}

export interface Flight {
  id: string;
  /** Where the element starts, from where it is drawn now, in its own (unzoomed) pixels. */
  dx: number;
  dy: number;
}

/**
 * How the nodes that are still there move from their old boxes to their new ones, and which nodes
 * arrive. Each delta is relative to its nearest animated ancestor, since an element moves with its
 * ancestors' transforms; boxes are in screen pixels, the deltas divided by the zoom. Nothing moves
 * with reduced motion.
 */
export function flights(
  doc: Document,
  before: ReadonlyMap<string, Box>,
  after: ReadonlyMap<string, Box>,
  options: { zoom: number; reduced: boolean; animatable?: (id: string) => boolean },
): { moves: Flight[]; entering: string[] } {
  if (options.reduced) return { moves: [], entering: [] };
  const zoom = options.zoom || 1;
  const able = options.animatable ?? (() => true);
  const absolute = new Map<string, { x: number; y: number }>();
  for (const [id, now] of after) {
    const was = before.get(id);
    if (was && able(id)) absolute.set(id, { x: was.left - now.left, y: was.top - now.top });
  }
  const moves: Flight[] = [];
  const entering: string[] = [];
  for (const id of order(doc)) {
    if (!after.has(id)) continue;
    const ancestor = ancestry(doc, id).find((node) => absolute.has(node.id));
    const own = absolute.get(id);
    if (!own) {
      const parentNew = ancestry(doc, id).some(
        (node) => after.has(node.id) && !before.has(node.id),
      );
      if (!before.has(id) && able(id) && !parentNew) entering.push(id);
      continue;
    }
    const base = ancestor ? absolute.get(ancestor.id) : undefined;
    const dx = (own.x - (base?.x ?? 0)) / zoom;
    const dy = (own.y - (base?.y ?? 0)) / zoom;
    if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) moves.push({ id, dx, dy });
  }
  return { moves, entering };
}

/** The workbench's motion, from the design system's tokens; none when reduced motion is asked for
 * (or nothing says it is not). */
export function motionOf(
  element: Element,
  speed: "fast" | "base" | "slow" = "base",
): { duration: number; easing: string } | undefined {
  if (
    typeof matchMedia !== "function" ||
    !matchMedia("(prefers-reduced-motion: no-preference)").matches
  )
    return undefined;
  const style = getComputedStyle(element);
  const duration = durationOf(style.getPropertyValue(`--wui-motion-duration-${speed}`));
  const easing = style.getPropertyValue("--wui-motion-easing-standard").trim();
  return duration ? { duration, easing: easing || "ease" } : undefined;
}

/**
 * How far a scroller scrolls on one axis to bring a box into it, as `scrollIntoView`'s `nearest`
 * does: nothing when the box is in it or covers it; else the near edges meet, or, for a box larger
 * than the scroller, the far ones.
 */
export function nearestShift(start: number, end: number, viewStart: number, viewEnd: number) {
  const fits = end - start <= viewEnd - viewStart;
  if (start < viewStart && end > viewEnd) return 0;
  if ((start < viewStart && fits) || (end > viewEnd && !fits)) return start - viewStart;
  if ((start < viewStart && !fits) || (end > viewEnd && fits)) return end - viewEnd;
  return 0;
}

/**
 * Scrolls `scroller` by the least that shows `box` (in viewport pixels) in it, and nothing else:
 * unlike `scrollIntoView`, never an ancestor or the page, whose scroll position is the reader's.
 */
export function revealIn(scroller: HTMLElement, box: Box) {
  const view = scroller.getBoundingClientRect();
  const top = view.top + scroller.clientTop;
  const left = view.left + scroller.clientLeft;
  const dy = nearestShift(box.top, box.bottom, top, top + scroller.clientHeight);
  const dx = nearestShift(box.left, box.right, left, left + scroller.clientWidth);
  if (dy) scroller.scrollTop += dy;
  if (dx) scroller.scrollLeft += dx;
}
