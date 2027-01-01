"use client";

import {
  childrenOf,
  type Document as DesignDocument,
  type Destination,
  type Language,
  type LayerStep,
} from "@weiui/composer-engine";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { inside } from "./diagnostics-model";
import { ancestry, captionOf, type Edge, isEmptyContainer, motionOf, nodeOf } from "./model";
import type { Modifiers } from "./Workbench";

interface Props {
  doc: DesignDocument;
  /** The selected nodes, the one the inspector shows first. */
  selection: readonly string[];
  locale: Language;
  /** A row the pointer is dropping on, where, and the slot of the container that takes it. */
  drop?: { row: string; edge: Edge; at: Destination };
  /** How many accessibility problems each node has (`countsOf`). */
  issues?: ReadonlyMap<string, number>;
  onSelect(id: string, modifiers?: Modifiers): void;
  onStep(step: LayerStep, move: boolean, extend?: boolean): void;
  onPress(e: PointerEvent, id: string): void;
  onKeyDown(e: KeyboardEvent): void;
  /** Whether a click that ends a drag should be ignored. */
  dragged(): boolean;
}

const steps: Readonly<Record<string, LayerStep>> = {
  ArrowUp: "previous",
  ArrowDown: "next",
  ArrowLeft: "parent",
  ArrowRight: "child",
};

/** The document as an ARIA tree: roving focus on the selected node, selection follows focus. */
export function Layers({
  doc,
  selection,
  locale,
  drop,
  issues,
  onSelect,
  onStep,
  onPress,
  onKeyDown,
  dragged,
}: Props) {
  const t = composerMessages(locale);
  const selected = selection[0] ?? doc.root;
  const tree = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const pressed = useRef(false);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());

  // A node selected elsewhere is never hidden in a collapsed branch.
  useEffect(() => {
    const open = ancestry(doc, selected).filter((node) => collapsed.has(node.id));
    if (open.length)
      setCollapsed((last) => new Set([...last].filter((id) => !open.some((n) => n.id === id))));
  }, [doc, selected, collapsed]);

  // While the tree has focus, focus follows the selection (after a move, undo or removal too).
  useEffect(() => {
    if (!focused.current || !tree.current) return;
    const active = document.activeElement;
    if (active && active !== document.body && !tree.current.contains(active)) return;
    const row = tree.current.querySelector<HTMLElement>(
      `[data-layer-item="${CSS.escape(selected)}"]`,
    );
    if (row && row !== active) row.focus();
  });

  /** Branches that fold away: drawn, out of reach, until their motion ends (none when reduced). */
  const [closing, setClosing] = useState<ReadonlySet<string>>(new Set());
  const closed = (id: string) =>
    setClosing((last) => {
      if (!last.has(id)) return last;
      const next = new Set(last);
      next.delete(id);
      return next;
    });
  const toggle = (id: string, open: boolean) => {
    if (open) closed(id);
    else if (tree.current && motionOf(tree.current, "fast"))
      setClosing((last) => new Set(last).add(id));
    setCollapsed((last) => {
      const next = new Set(last);
      if (open) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey) return;
    const step = steps[e.key];
    if (e.shiftKey && e.altKey && e.key === "ArrowRight") {
      // Alt + Shift + → moves into the next container: a key the canvas shares.
      onKeyDown(e);
      return;
    }
    if (e.shiftKey) {
      // Shift with ↑ or ↓ grows or shrinks the selection along the siblings.
      if (step && (e.key === "ArrowUp" || e.key === "ArrowDown") && !e.altKey) {
        e.preventDefault();
        onStep(step, false, true);
      }
      return;
    }
    const node = nodeOf(doc, selected);
    if (node && step && !e.altKey) {
      const children = childrenOf(node);
      const open = children.length > 0 && !collapsed.has(node.id);
      // As a tree: → opens a closed node, ← closes an open one, before moving.
      if (e.key === "ArrowRight" && children.length && !open) {
        e.preventDefault();
        toggle(node.id, true);
        return;
      }
      if (e.key === "ArrowLeft" && open) {
        e.preventDefault();
        toggle(node.id, false);
        return;
      }
    }
    if (step) {
      e.preventDefault();
      onStep(step, e.altKey);
      return;
    }
    if ((e.key === "Home" || e.key === "End") && !e.altKey) {
      const rows = [...(tree.current?.querySelectorAll<HTMLElement>("[data-layer-item]") ?? [])];
      const row = e.key === "Home" ? rows[0] : rows.at(-1);
      if (row?.dataset.layerItem) {
        e.preventDefault();
        onSelect(row.dataset.layerItem);
      }
      return;
    }
    onKeyDown(e);
  };

  function item(id: string, level: number, position: number, size: number): ReactNode {
    const node = nodeOf(doc, id);
    if (!node) return null;
    const children = childrenOf(node);
    const open = !collapsed.has(id);
    const caption = captionOf(node);
    const edge = drop?.row === id ? drop.edge : undefined;
    // The container that takes the drop is outlined and named, wherever the pointer is in it.
    const target = drop?.at.parent === id;
    const empty = isEmptyContainer(node);
    const d = t.diagnostics;
    const own = issues?.get(id) ?? 0;
    // A folded branch says what its hidden rows would: how many problems are inside it.
    const folded = issues && children.length > 0 && !open ? inside(doc, id, issues) : 0;
    return (
      <div
        key={id}
        role="treeitem"
        aria-level={level}
        aria-posinset={position}
        aria-setsize={size}
        aria-selected={selection.includes(id)}
        aria-expanded={children.length ? open : undefined}
        tabIndex={id === selected ? 0 : -1}
        data-layer-item={id}
        className="wc-layer"
        onFocus={(e) => {
          // A press focuses the row before its click, which selects with the modifiers held.
          if (e.target === e.currentTarget && id !== selected && !pressed.current) onSelect(id);
        }}
      >
        {/* biome-ignore lint/a11y: the row is the visible part of its treeitem, which takes focus and handles the keys */}
        <div
          className="wc-layer-row"
          data-layer={id}
          data-drop={edge}
          data-drop-target={target ? "" : undefined}
          style={{ paddingInlineStart: `calc(${level - 1} * var(--wui-spacing-4))` }}
          onPointerDown={(e) => {
            pressed.current = true;
            window.addEventListener(
              "pointerup",
              () => setTimeout(() => (pressed.current = false)),
              {
                once: true,
                capture: true,
              },
            );
            if (id !== doc.root) onPress(e, id);
          }}
          onClick={(e) => {
            if (dragged() && e.detail !== 0) return;
            // Focus first: focusing a row selects it alone, the click then adds the modifiers.
            (e.currentTarget.parentElement as HTMLElement).focus();
            onSelect(id, { extend: e.shiftKey, toggle: e.ctrlKey || e.metaKey });
          }}
        >
          <span
            className="wc-twisty"
            aria-hidden="true"
            data-leaf={children.length ? undefined : ""}
            // Only a real twisty takes the press; a leaf's empty place is part of the row.
            onPointerDown={children.length ? (e) => e.stopPropagation() : undefined}
            onClick={
              children.length
                ? (e) => {
                    e.stopPropagation();
                    toggle(id, !open);
                  }
                : undefined
            }
          >
            {children.length ? (open ? "▾" : "▸") : ""}
          </span>
          <code className="wc-layer-name">{node.component}</code>
          {caption && <span className="wc-layer-caption">{caption}</span>}
          {node.slot && (
            <span className="wc-layer-slot">{format(t.slot, { slot: node.slot })}</span>
          )}
          {empty && <span className="wc-layer-empty">{t.emptyHere}</span>}
          {own > 0 && (
            <span className="wc-layer-issues" data-issues={own}>
              <span aria-hidden="true">{`⚠ ${own}`}</span>
              <span className="wc-visually-hidden">
                {own === 1 ? d.one : format(d.some, { count: own })}
              </span>
            </span>
          )}
          {folded > 0 && (
            <span className="wc-layer-issues" data-inside={folded}>
              <span aria-hidden="true">{`⚠ ${format(d.inside, { count: folded })}`}</span>
              <span className="wc-visually-hidden">{format(d.insideLabel, { count: folded })}</span>
            </span>
          )}
          {target && drop && (
            <span className="wc-layer-target">
              {format(t.dropInto, { component: node.component, position: drop.at.index + 1 })}
            </span>
          )}
          {edge && <span className="wc-visually-hidden">{t.dropHere}</span>}
        </div>
        {children.length > 0 && open && (
          // biome-ignore lint/a11y/useSemanticElements: a group of treeitems in an ARIA tree, not a form group
          <div role="group">
            {children.map((child, index) => item(child, level + 1, index + 1, children.length))}
          </div>
        )}
        {children.length > 0 && !open && closing.has(id) && (
          <div
            className="wc-layer-closing"
            aria-hidden="true"
            inert
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) closed(id);
            }}
          >
            {children.map((child, index) => item(child, level + 1, index + 1, children.length))}
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="wc-layers" aria-labelledby="wc-layers-title">
      <h2 id="wc-layers-title">{t.layers}</h2>
      <p id="wc-layers-hint" className="wc-hint">
        {t.layersHint}
      </p>
      <div
        ref={tree}
        role="tree"
        aria-multiselectable="true"
        aria-labelledby="wc-layers-title"
        aria-describedby="wc-layers-hint"
        onKeyDown={keys}
        onFocus={() => {
          focused.current = true;
        }}
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
            focused.current = false;
        }}
      >
        {item(doc.root, 1, 1, 1)}
      </div>
    </section>
  );
}
