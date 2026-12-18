"use client";

import {
  childrenOf,
  type Document as DesignDocument,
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
import { format, messagesOf } from "../../../i18n";
import { ancestry, captionOf, type Edge, nodeOf } from "./model";

interface Props {
  doc: DesignDocument;
  selected: string;
  locale: Language;
  /** A row the pointer is dropping on, and where. */
  drop?: { row: string; edge: Edge };
  onSelect(id: string): void;
  onStep(step: LayerStep, move: boolean): void;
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
  selected,
  locale,
  drop,
  onSelect,
  onStep,
  onPress,
  onKeyDown,
  dragged,
}: Props) {
  const t = messagesOf(locale).composer;
  const tree = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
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

  const toggle = (id: string, open: boolean) =>
    setCollapsed((last) => {
      const next = new Set(last);
      if (open) next.delete(id);
      else next.add(id);
      return next;
    });

  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const node = nodeOf(doc, selected);
    const step = steps[e.key];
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
    return (
      <div
        key={id}
        role="treeitem"
        aria-level={level}
        aria-posinset={position}
        aria-setsize={size}
        aria-selected={id === selected}
        aria-expanded={children.length ? open : undefined}
        tabIndex={id === selected ? 0 : -1}
        data-layer-item={id}
        className="wc-layer"
        onFocus={(e) => {
          if (e.target === e.currentTarget && id !== selected) onSelect(id);
        }}
      >
        {/* biome-ignore lint/a11y: the row is the visible part of its treeitem, which takes focus and handles the keys */}
        <div
          className="wc-layer-row"
          data-layer={id}
          data-drop={edge}
          style={{ paddingInlineStart: `calc(${level - 1} * var(--wui-spacing-4))` }}
          onPointerDown={(e) => {
            if (id !== doc.root) onPress(e, id);
          }}
          onClick={(e) => {
            if (dragged() && e.detail !== 0) return;
            onSelect(id);
            (e.currentTarget.parentElement as HTMLElement).focus();
          }}
        >
          <span
            className="wc-twisty"
            aria-hidden="true"
            data-leaf={children.length ? undefined : ""}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (children.length) toggle(id, !open);
            }}
          >
            {children.length ? (open ? "▾" : "▸") : ""}
          </span>
          <code className="wc-layer-name">{node.component}</code>
          {caption && <span className="wc-layer-caption">{caption}</span>}
          {node.slot && (
            <span className="wc-layer-slot">{format(t.slot, { slot: node.slot })}</span>
          )}
          {edge && <span className="wc-visually-hidden">{t.dropHere}</span>}
        </div>
        {children.length > 0 && open && (
          // biome-ignore lint/a11y/useSemanticElements: a group of treeitems in an ARIA tree, not a form group
          <div role="group">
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
