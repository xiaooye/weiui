import {
  isPartElement,
  ownParts,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import {
  type LocalizedOptions,
  localizedStrings,
  type TreeViewStrings,
  treeViewStrings,
} from "../i18n";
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
  stopPropagation,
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

/**
 * A node as a runtime's tree view takes it: Core's node with an `icon` the runtime renders before
 * its label (`Icon`: React's `ReactNode`), and children of the same kind. (Added 2026-12-17.)
 */
export interface TreeNode<Icon = unknown> extends TreeViewNode {
  icon?: Icon;
  children?: readonly TreeNode<Icon>[];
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

export interface TreeViewOptions<Node extends TreeViewNode = TreeViewNode>
  extends LocalizedOptions<TreeViewStrings> {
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
  /** @remarks Whether the tree supports a single selected item or multiple selections.  @default "single" */
  selectionMode?: Live<TreeViewSelectionMode>;
  /** The chosen node of a single selection. Only the owner holds it. */
  selected?: () => string | undefined;
  /** Called with the node a click, Enter or Space chooses, in either selection mode. */
  onSelectedChange?: (id: string) => void;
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
  /** The tree's accessible name. @default the strings table's `treeView.label` */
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
  /**
   * One treeitem: it holds its row and, open, its children's group. It is what takes focus (one
   * tab stop for the tree, moved by the arrow keys), and it takes the keys.
   */
  getItemProps(node: Node): WeiDOMProps;
  /**
   * The row a treeitem shows. It takes neither focus nor a press of its own — its treeitem takes
   * both —: render it as a plain element, not a button.
   */
  /** `depth`: how deep the node sits, 0 at the top; found in the tree when not given. */
  getTriggerProps(node: Node, depth?: number): WeiDOMProps;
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

export function createTreeViewController<Node extends TreeViewNode = TreeViewNode>(
  options: TreeViewOptions<Node>,
): TreeViewController<Node> {
  const ids = createIds("tree-view", options.id);
  const text = localizedStrings(treeViewStrings, options);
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
  /** How deep a node sits: 0 for a top-level one; `undefined` for one not in the tree. */
  const depthOf = (id: string, among: readonly Node[] = nodes(), depth = 0): number | undefined => {
    for (const node of among) {
      if (node.id === id) return depth;
      const found = depthOf(id, childrenOf(node), depth + 1);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const descendants = (node: Node): string[] =>
    childrenOf(node).flatMap((child) => [child.id, ...descendants(child)]);

  const expandedIds = (): ReadonlySet<string> => {
    const held = options.expanded?.();
    return held === undefined ? store.getState().expanded : new Set(held);
  };
  const isExpanded = (id: string) => {
    const held = options.expanded?.();
    return held === undefined ? store.getState().expanded.has(id) : held.includes(id);
  };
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
  const isChosen = (id: string) => {
    const held = options.selectedIds?.();
    return held === undefined ? store.getState().selected.has(id) : held.includes(id);
  };
  const isSelected = (id: string) =>
    mode() === "multiple" ? isChosen(id) : options.selected?.() === id;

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
    options.onSelectedChange?.(id);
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
    if (childrenOf(node).length === 0) return isChosen(node.id) ? "checked" : "unchecked";
    const all = [node.id, ...descendants(node)];
    const picked = chosen();
    const count = all.filter((each) => picked.has(each)).length;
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

  /** The first row, top to bottom, that can take focus and that `fits`. */
  const firstRow = (
    fits: (id: string) => boolean,
    among: readonly Node[] = nodes(),
  ): string | undefined => {
    for (const node of among) {
      if (!node.disabled && fits(node.id)) return node.id;
      const found =
        isBranch(node) && isExpanded(node.id) ? firstRow(fits, childrenOf(node)) : undefined;
      if (found !== undefined) return found;
    }
    return undefined;
  };

  /**
   * Whether a row is the one the Tab key reaches: the first chosen row that can take focus, or
   * else the first row that can.
   */
  const isTabStop = (id: string): boolean => {
    const selected = isSelected(id);
    // Every row asks as it renders, and most are neither chosen nor the first: no walk for those.
    if (!selected && firstRow(() => true) !== id) return false;
    const picked = mode() === "multiple" ? chosen() : new Set([options.selected?.()]);
    const first = firstRow((each) => picked.has(each));
    return selected ? first === id : first === undefined;
  };

  let search = "";
  let typedAt = Number.NEGATIVE_INFINITY;

  /** Focus row `index`: the page's treeitems are the rows, in the same order. */
  const focusRow = (item: unknown, index: number, count: number) => {
    if (!isPartElement(item)) return;
    const root = item.closest(partSelector("tree-view", "root"));
    if (!isPartElement(root)) return;
    const items = ownParts(root, "tree-view", "item");
    // A page that does not show the rows the controller expects is left alone.
    if (items.length === count) items[index]?.focus();
  };

  const keydown = (nodeId: string) => (event: WeiUIEvent) => {
    // A treeitem holds its children's treeitems: a key from one of them, or from a part inside the
    // row (its checkbox), is not this row's.
    if (event.target !== event.currentTarget) return;
    const list = rows();
    const index = list.findIndex((row) => row.node.id === nodeId);
    const current = list[index];
    if (current === undefined) return;
    const focus = (target: number) => {
      if (target >= 0 && target < list.length) focusRow(event.currentTarget, target, list.length);
    };
    /** The nearest row from `from` on, in `step`'s direction, that can take focus; -1 for none. */
    const enabled = (from: number, step: 1 | -1) => {
      for (let at = from; at >= 0 && at < list.length; at += step)
        if (!list[at]?.node.disabled) return at;
      return -1;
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
      // The arrows, Home and End pass over a disabled row: it cannot take focus.
      case "ArrowDown":
        prevent(event);
        focus(enabled(index + 1, 1));
        break;
      case "ArrowUp":
        prevent(event);
        focus(enabled(index - 1, -1));
        break;
      case "ArrowRight":
        prevent(event);
        // A closed branch opens; an open one hands focus to its first child that can take it.
        if (branch && !open) toggle(nodeId);
        else if (branch) {
          const child = enabled(index + 1, 1);
          if (list[child]?.parentId === nodeId) focus(child);
        }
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
        focus(enabled(0, 1));
        break;
      case "End":
        prevent(event);
        focus(enabled(list.length - 1, -1));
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

  /** A press on a row: a branch opens or closes, and the row is chosen, or checked. */
  const press = (node: Node) => {
    if (node.disabled) return;
    if (isBranch(node)) toggle(node.id);
    if (live(options.checkboxes ?? false)) toggleCheck(node.id);
    else select(node.id);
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
        "aria-label": live(options.label) || text.strings().label,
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
          // The treeitem itself takes focus (one tab stop, moved by the arrows), so that its
          // states are read with it. A disabled one takes none.
          tabindex: node.disabled ? undefined : isTabStop(node.id) ? 0 : -1,
        },
        listeners: {
          keydown: keydown(node.id),
          // A press on the treeitem — its row — chooses it (and opens or closes a branch); a press
          // in a child's treeitem is the child's.
          click: (event) => {
            const target = event.target;
            if (isPartElement(target)) {
              const owner = target.closest(partSelector("tree-view", "item"));
              if (owner !== null && owner !== event.currentTarget) return;
            }
            press(node);
          },
        },
      };
    },
    getTriggerProps: (node, depth = depthOf(node.id) ?? 0) => ({
      attributes: {
        ...semanticPart("tree-view", "trigger", {
          selected: isSelected(node.id),
          disabled: Boolean(node.disabled),
        }),
        // The row takes no focus of its own, nor a press: its treeitem takes both.
        "data-depth": depth,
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
          "aria-label": text.strings().check(node.label),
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
