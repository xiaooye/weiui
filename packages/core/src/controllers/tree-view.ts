import {
  isPartElement,
  ownParts,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  findLabel,
  isShortcut,
  type Live,
  live,
  prevent,
  timeOf,
} from "./shared";

export type TreeViewSelectionMode = "single" | "multiple";

/** One node of the tree, as the controller reads it. An owner's node may carry more. */
export interface TreeViewNode {
  id: string;
  label: string;
  children?: readonly TreeViewNode[];
  /** A branch whose children may not be there yet: they are asked of `loadChildren`. */
  hasChildren?: boolean;
  disabled?: boolean;
}

/** A tri-state checkbox: a branch is checked when it and all below it are. */
export type TreeViewCheckState = "checked" | "unchecked" | "indeterminate";

export interface TreeViewState<Node extends TreeViewNode = TreeViewNode> {
  /** The open branches, while the tree holds them itself. */
  expanded: ReadonlySet<string>;
  /** The chosen nodes of a multiple selection (or of the checkboxes), while the tree holds them. */
  selected: ReadonlySet<string>;
  /** The branches whose children are being loaded. */
  loading: ReadonlySet<string>;
  /** Children that `loadChildren` brought, by the branch they belong to. */
  loaded: ReadonlyMap<string, readonly Node[]>;
}

export interface TreeViewOptions<Node extends TreeViewNode = TreeViewNode> {
  id: string;
  /** The tree's top-level nodes. Give an accessor when the owner can change them. */
  nodes: Live<readonly Node[]>;
  /** The branches open at first, when the tree holds that itself. */
  defaultExpanded?: readonly string[];
  /**
   * The owner's open branches. While this returns a list, the tree shows exactly that and changes
   * nothing on its own: a toggle only reports the list it asks for, through `onExpandedChange`.
   */
  expanded?: () => readonly string[] | undefined;
  onExpandedChange?: (expanded: readonly string[]) => void;
  /** @default "single" */
  selectionMode?: Live<TreeViewSelectionMode>;
  /** The chosen node of a single selection. Only the owner holds it. */
  selected?: () => string | undefined;
  /** Called with the node a click, Enter or Space chooses, in either selection mode. */
  onSelect?: (id: string) => void;
  /** The nodes chosen at first in a multiple selection, when the tree holds them itself. */
  defaultSelectedIds?: readonly string[];
  /** The owner's multiple selection: as `expanded`, the tree then only reports what it asks for. */
  selectedIds?: () => readonly string[] | undefined;
  onSelectedIdsChange?: (ids: readonly string[]) => void;
  /** Each node carries a checkbox; choosing a node checks it and everything below it. */
  checkboxes?: Live<boolean>;
  /**
   * Brings the children of a branch marked `hasChildren` that has none yet, when it opens.
   * Returning nothing loads nothing.
   */
  loadChildren?: (node: Node) => Promise<readonly Node[]> | undefined;
  /** The tree's accessible name. @default "Tree view" */
  label?: Live<string | undefined>;
}

export interface TreeViewController<Node extends TreeViewNode = TreeViewNode>
  extends Controller<TreeViewState<Node>> {
  /** The top-level nodes. */
  getNodes(): readonly Node[];
  /** A node's children: its own, or the ones loaded for it. */
  childrenOf(node: Node): readonly Node[];
  /** Whether a node is a branch: it has children, or may load some. */
  isBranch(node: Node): boolean;
  isExpanded(id: string): boolean;
  isSelected(id: string): boolean;
  isLoading(id: string): boolean;
  checkState(node: Node): TreeViewCheckState;
  /** Opens a closed branch (loading its children if it must) or closes an open one. */
  toggle(id: string): void;
  /** Chooses a node: a multiple selection takes it in or lets it go; the owner hears of it. */
  select(id: string): void;
  /** Checks a node and everything below it, or unchecks them all when all were checked. */
  toggleCheck(id: string): void;
  getRootProps(): WeiDOMProps;
  getItemProps(node: Node): WeiDOMProps;
  getTriggerProps(node: Node, depth: number): WeiDOMProps;
  getIndicatorProps(node: Node): WeiDOMProps;
  getCheckboxProps(node: Node): WeiDOMProps;
  getBranchProps(node: Node): WeiDOMProps;
}

/** A node as the keyboard sees it: one row of the tree as it is open now. */
interface Row<Node> {
  node: Node;
  parentId: string | undefined;
}

/** How long a pause ends a type-ahead search, in milliseconds. */
const TYPEAHEAD_RESET = 500;

/** Keeps a press inside a nested control from also reaching the row around it. */
function stopPropagation(event: unknown): void {
  const stop = (event as { stopPropagation?: unknown }).stopPropagation;
  if (typeof stop === "function") stop.call(event);
}

export function createTreeViewController<Node extends TreeViewNode = TreeViewNode>(
  options: TreeViewOptions<Node>,
): TreeViewController<Node> {
  const ids = createIds("tree-view", options.id);
  const store = createStore<TreeViewState<Node>>({
    expanded: new Set(options.defaultExpanded ?? []),
    selected: new Set(options.defaultSelectedIds ?? []),
    loading: new Set(),
    loaded: new Map(),
  });
  const patch = (next: Partial<TreeViewState<Node>>) =>
    store.setState((state) => ({ ...state, ...next }));
  const nodes = () => live(options.nodes);
  const mode = () => live(options.selectionMode ?? "single");

  const childrenOf = (node: Node): readonly Node[] => {
    // A node's own children are of the owner's type: the tree is handed nodes of one kind.
    if (node.children?.length) return node.children as readonly Node[];
    return store.getState().loaded.get(node.id) ?? [];
  };
  const isBranch = (node: Node) => Boolean(node.children?.length) || Boolean(node.hasChildren);
  const find = (id: string, among: readonly Node[] = nodes()): Node | undefined => {
    for (const node of among) {
      if (node.id === id) return node;
      const found = find(id, childrenOf(node));
      if (found) return found;
    }
    return undefined;
  };
  const descendants = (node: Node): string[] =>
    childrenOf(node).flatMap((child) => [child.id, ...descendants(child)]);

  const expandedIds = (): ReadonlySet<string> => {
    const held = options.expanded?.();
    return held === undefined ? store.getState().expanded : new Set(held);
  };
  const isExpanded = (id: string) => expandedIds().has(id);
  const setExpanded = (next: Set<string>) => {
    if (options.expanded?.() === undefined) patch({ expanded: next });
    options.onExpandedChange?.([...next]);
  };

  const chosen = (): ReadonlySet<string> => {
    const held = options.selectedIds?.();
    return held === undefined ? store.getState().selected : new Set(held);
  };
  const setChosen = (next: Set<string>) => {
    if (options.selectedIds?.() === undefined) patch({ selected: next });
    options.onSelectedIdsChange?.([...next]);
  };
  const isSelected = (id: string) =>
    mode() === "multiple" ? chosen().has(id) : options.selected?.() === id;

  const load = (node: Node) => {
    const { loading } = store.getState();
    if (!node.hasChildren || childrenOf(node).length > 0 || loading.has(node.id)) return;
    const pending = options.loadChildren?.(node);
    if (pending === undefined) return;
    patch({ loading: new Set(loading).add(node.id) });
    // A loader that fails leaves the branch empty, and its error to the caller's page, as before.
    void pending
      .then((children) => {
        patch({ loaded: new Map(store.getState().loaded).set(node.id, children) });
      })
      .finally(() => {
        const next = new Set(store.getState().loading);
        next.delete(node.id);
        patch({ loading: next });
      });
  };

  const toggle = (id: string) => {
    const node = find(id);
    if (node === undefined) return;
    const next = new Set(expandedIds());
    if (next.delete(id)) {
      setExpanded(next);
      return;
    }
    next.add(id);
    setExpanded(next);
    load(node);
  };

  const select = (id: string) => {
    if (mode() === "multiple") {
      const next = new Set(chosen());
      if (!next.delete(id)) next.add(id);
      setChosen(next);
    }
    options.onSelect?.(id);
  };

  const toggleCheck = (id: string) => {
    const node = find(id);
    if (node === undefined) return;
    const affected = [id, ...descendants(node)];
    const next = new Set(chosen());
    if (affected.every((each) => next.has(each))) for (const each of affected) next.delete(each);
    else for (const each of affected) next.add(each);
    setChosen(next);
  };

  const checkState = (node: Node): TreeViewCheckState => {
    const all = [node.id, ...descendants(node)];
    const count = all.filter((each) => chosen().has(each)).length;
    if (count === 0) return "unchecked";
    return count === all.length ? "checked" : "indeterminate";
  };

  /** The rows of the tree as it is open now, top to bottom: what the page shows. */
  const rows = (): Row<Node>[] => {
    const open = expandedIds();
    const walk = (among: readonly Node[], parentId: string | undefined): Row<Node>[] =>
      among.flatMap((node) => [
        { node, parentId },
        ...(isBranch(node) && open.has(node.id) ? walk(childrenOf(node), node.id) : []),
      ]);
    return walk(nodes(), undefined);
  };

  /**
   * The one row the Tab key reaches: the first chosen row that can take focus, or else the first
   * row that can.
   */
  const tabStop = (): string | undefined => {
    const reachable = rows().filter((row) => !row.node.disabled);
    return (reachable.find((row) => isSelected(row.node.id)) ?? reachable[0])?.node.id;
  };

  let search = "";
  let typedAt = Number.NEGATIVE_INFINITY;

  /** Focus row `index`: the page's triggers are the rows, in the same order. */
  const focusRow = (trigger: unknown, index: number, count: number) => {
    if (!isPartElement(trigger)) return;
    const root = trigger.closest(partSelector("tree-view", "root"));
    if (!isPartElement(root)) return;
    const triggers = ownParts(root, "tree-view", "trigger");
    // A page that does not show the rows the controller expects is left alone.
    if (triggers.length === count) triggers[index]?.focus();
  };

  const keydown = (nodeId: string) => (event: WeiUIEvent) => {
    const list = rows();
    const index = list.findIndex((row) => row.node.id === nodeId);
    const current = list[index];
    if (current === undefined) return;
    const focus = (target: number) => {
      if (target >= 0 && target < list.length) focusRow(event.currentTarget, target, list.length);
    };
    const key = event.key ?? "";

    // A printable letter searches the rows' labels for one that starts with what was typed.
    if (key.length === 1 && /\S/.test(key) && !isShortcut(event)) {
      prevent(event);
      const now = timeOf(event);
      if (now - typedAt > TYPEAHEAD_RESET) search = "";
      search += key.toLowerCase();
      typedAt = now;
      const labels = list.map((row) =>
        row.node.disabled ? undefined : row.node.label.toLowerCase(),
      );
      focus(findLabel(labels, search, index));
      return;
    }

    const branch = isBranch(current.node);
    const open = isExpanded(nodeId);
    switch (key) {
      case "ArrowDown":
        prevent(event);
        focus(index + 1);
        break;
      case "ArrowUp":
        prevent(event);
        focus(index - 1);
        break;
      case "ArrowRight":
        prevent(event);
        // A closed branch opens; an open one hands focus to its first child.
        if (branch && !open) toggle(nodeId);
        else if (branch) focus(index + 1);
        break;
      case "ArrowLeft": {
        prevent(event);
        // An open branch closes; anything else hands focus to its parent.
        if (branch && open) toggle(nodeId);
        else if (current.parentId !== undefined) {
          const parent = current.parentId;
          focus(list.findIndex((row) => row.node.id === parent));
        }
        break;
      }
      case "Home":
        prevent(event);
        focus(0);
        break;
      case "End":
        prevent(event);
        focus(list.length - 1);
        break;
      case "Enter":
      case " ":
        // Prevented, so that the key does not also click the row and open or close it.
        prevent(event);
        if (live(options.checkboxes ?? false)) toggleCheck(nodeId);
        else select(nodeId);
        break;
    }
  };

  return {
    ...baseController(store),
    getNodes: nodes,
    childrenOf,
    isBranch,
    isExpanded,
    isSelected,
    isLoading: (id) => store.getState().loading.has(id),
    checkState,
    toggle,
    select,
    toggleCheck,
    getRootProps: () => ({
      attributes: {
        ...semanticPart("tree-view", "root"),
        id: ids.root,
        role: "tree",
        "aria-label": live(options.label) || "Tree view",
        "aria-multiselectable": mode() === "multiple" ? true : undefined,
      },
    }),
    getItemProps: (node) => {
      const branch = isBranch(node);
      const open = isExpanded(node.id);
      const selected = isSelected(node.id);
      return {
        attributes: {
          ...semanticPart("tree-view", "item", {
            state: branch ? (open ? "open" : "closed") : undefined,
            selected,
            disabled: Boolean(node.disabled),
          }),
          role: "treeitem",
          "data-tree-node-id": node.id,
          "aria-expanded": branch ? open : undefined,
          "aria-selected": selected,
          "aria-disabled": node.disabled || undefined,
        },
      };
    },
    getTriggerProps: (node, depth) => ({
      attributes: {
        ...semanticPart("tree-view", "trigger", {
          selected: isSelected(node.id),
          disabled: Boolean(node.disabled),
        }),
        type: "button",
        disabled: Boolean(node.disabled),
        "data-depth": depth,
        tabindex: tabStop() === node.id ? 0 : -1,
      },
      listeners: {
        click: () => {
          if (isBranch(node)) toggle(node.id);
          if (live(options.checkboxes ?? false)) toggleCheck(node.id);
          else select(node.id);
        },
        keydown: keydown(node.id),
      },
      style: { "--wui-tree-depth": String(depth) },
    }),
    getIndicatorProps: (node) => ({
      attributes: {
        ...semanticPart("tree-view", "indicator"),
        "data-expanded": isExpanded(node.id) ? "" : undefined,
        "data-leaf": isBranch(node) ? undefined : "",
        "aria-hidden": "true",
      },
    }),
    getCheckboxProps: (node) => {
      const state = checkState(node);
      return {
        attributes: {
          ...semanticPart("tree-view", "checkbox", { state }),
          type: "checkbox",
          checked: state === "checked",
          "aria-label": `Check ${node.label}`,
          tabindex: -1,
        },
        listeners: {
          // The checkbox sits inside the row: its press checks, and must not also choose the row.
          change: (event) => {
            stopPropagation(event);
            toggleCheck(node.id);
          },
          click: stopPropagation,
        },
      };
    },
    getBranchProps: () => ({
      attributes: { ...semanticPart("tree-view", "branch"), role: "group" },
    }),
  };
}
