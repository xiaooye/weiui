/*
 * What the workbench works out from a document and the catalog: nothing here names a component,
 * a prop or a part; everything comes from the engine's `catalog`.
 */

import {
  type Box,
  type Change,
  type Command,
  type Component,
  canPlace,
  catalog,
  childrenOf,
  components,
  type DesignNode,
  type DesignTheme,
  type Destination,
  type Document,
  edit,
  holdsText,
  isComponent,
  isContainer,
  type LayerStep,
  openEditor,
  type Point,
  parentOf,
  stepLayer,
  subtree,
  takes,
  type Value,
} from "@weiui/composer-engine";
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
 * that takes some; with what it takes and the slot each fills. A component that works only inside
 * another (its catalog `parent`) is offered there as its parts are. */
export function contextual(
  doc: Document,
  selected: string,
): { host: DesignNode; items: { component: Component; slot?: string }[] } | undefined {
  const node = nodeOf(doc, selected);
  for (const host of node ? [node, ...ancestry(doc, selected)] : []) {
    const entry = catalog[host.component];
    const items: { component: Component; slot?: string }[] = components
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
    const container = isContainer(node.component);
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
  let scratch = openEditor(doc);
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
