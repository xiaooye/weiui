"use client";
import {
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { computeDropIndicator, type DropIndicator } from "../lib/compute-drop-indicators";
import { computeDropAction, type Edge, locateNode } from "../lib/drop-logic";
import { DropZones } from "../lib/drop-zones";
import { useInteractionManager } from "../lib/interaction-manager";
import { renderTree } from "../lib/render-preview";
import { type Rect, SelectionOutline, useComposerRects } from "../lib/selection-overlay";
import type { ComponentNode, TreeAction } from "../lib/tree";
import { CHIP_CONTAINERS, LayoutChips } from "./LayoutChips";
import { Rulers } from "./Rulers";
import { TreeErrorBoundary } from "./TreeErrorBoundary";

export type { ViewportPreset } from "../lib/interaction-manager";

const CONTAINERS = new Set([
  "Card",
  "Stack",
  "Grid",
  "Container",
  "Dialog",
  "Drawer",
  "Accordion",
  "Tabs",
]);

export interface WysiwygCanvasProps {
  tree: ComponentNode[];
  onDropActions?: (actions: TreeAction[]) => void;
  onUpdateProps?: (id: string, props: Record<string, unknown>) => void;
}

export function WysiwygCanvas({ tree, onDropActions, onUpdateProps }: WysiwygCanvasProps) {
  const im = useInteractionManager();
  const selectedId = im.state.selection.primary;
  const viewport = im.state.viewport;
  const scale = im.state.zoom / 100;
  const stageRef = useRef<HTMLDivElement>(null);
  const rects = useComposerRects(stageRef, tree, scale);
  const maxInlineSize = viewport === "full" ? "100%" : `${viewport}px`;
  const selectedRect = selectedId ? (rects.get(selectedId) ?? null) : null;
  const selectedNode = selectedId ? findNode(tree, selectedId) : null;
  const showChips =
    selectedNode != null && onUpdateProps != null && CHIP_CONTAINERS.has(selectedNode.type);

  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const [activeEdge, setActiveEdge] = useState<Edge | null>(null);
  const [activeIndicator, setActiveIndicator] = useState<DropIndicator | null>(null);
  const [mouseHoverId, setMouseHoverId] = useState<string | null>(null);

  const drag = im.state.drag;
  const isDragging = drag != null;

  const hoverNode = hoverNodeId ? findNode(tree, hoverNodeId) : null;
  const hoverRect = hoverNodeId ? (rects.get(hoverNodeId) ?? null) : null;
  const mouseHoverRect: Rect | null =
    mouseHoverId && mouseHoverId !== selectedId ? (rects.get(mouseHoverId) ?? null) : null;

  const onStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (im.state.previewMode) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-composer-id]");
    if (target?.dataset.composerId) {
      const mode = e.shiftKey ? "add" : e.metaKey || e.ctrlKey ? "toggle" : "replace";
      im.select(target.dataset.composerId, mode);
    } else if (tree.length > 0) {
      // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
      im.select(tree[0]!.id, "replace");
    } else {
      im.clearSelection();
    }
  };

  // Double-click walks up to the selected node's parent so users can escape
  // out of a deeply-nested leaf and reach a Stack / Card / Grid container.
  const onStageDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-composer-id]");
    const clickedId = target?.dataset.composerId ?? null;
    if (!clickedId) return;
    // Walk up to the first ancestor [data-composer-id]
    const parent = target?.parentElement?.closest<HTMLElement>("[data-composer-id]");
    if (parent?.dataset.composerId) {
      e.preventDefault();
      im.select(parent.dataset.composerId, "replace");
    }
  };

  const onStageMouseOver = (e: MouseEvent<HTMLDivElement>) => {
    if (isDragging) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-composer-id]");
    setMouseHoverId(el?.dataset.composerId ?? null);
  };

  const onStageMouseLeave = () => {
    setMouseHoverId(null);
  };

  // Pointer-down on any rendered node starts a reorder-drag session after a
  // 4px movement threshold. Sub-threshold presses fall through to onClick so
  // click-to-select keeps working. No preventDefault — we want the click to fire.
  const onStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (im.state.previewMode || e.button !== 0) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-composer-draggable='true']",
    );
    if (!target?.dataset.composerId) return;
    const id = target.dataset.composerId;
    const startX = e.clientX;
    const startY = e.clientY;
    let started = false;

    const onMove = (ev: PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) {
        started = true;
        im.startDrag({
          kind: "reorder",
          payload: [id],
          pointer: { x: ev.clientX, y: ev.clientY },
        });
      }
      if (started && im.state.drag) im.updateDragPointer({ x: ev.clientX, y: ev.clientY });
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (started && im.state.drag) {
        im.commitRef.current?.({ x: ev.clientX, y: ev.clientY });
        im.endDrag();
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const onStageContextMenu = (e: MouseEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-composer-id]");
    const id = target?.dataset.composerId;
    if (!id) return;
    e.preventDefault();
    im.select(id, "replace");
    im.openContextMenu({ id, x: e.clientX, y: e.clientY });
  };

  // Register the drop-commit callback with the interaction manager on every
  // render (ref-based — no re-render churn). Palette's onDragEnd calls this
  // BEFORE clearing drag state, so we always have a live drag session here.
  im.commitRef.current = (pointer: { x: number; y: number }) => {
    const d = im.state.drag;
    if (!d) return;
    if (d.kind === "palette") {
      const newNode = d.payload as ComponentNode;
      const indicator = computeDropIndicator({
        tree,
        rects,
        pointer,
        containers: CONTAINERS,
      });
      if (!indicator) {
        onDropActions?.([{ type: "INSERT", parentId: null, index: tree.length, node: newNode }]);
        return;
      }
      if (indicator.betweenIndex != null) {
        onDropActions?.([
          {
            type: "INSERT",
            parentId: indicator.targetId,
            index: indicator.betweenIndex,
            node: newNode,
          },
        ]);
        return;
      }
      const ctx = locateNode(tree, indicator.targetId);
      const targetNode = findNode(tree, indicator.targetId);
      if (!ctx || !targetNode || !indicator.edge) return;
      const actions = computeDropAction(ctx, indicator.edge, newNode, targetNode);
      if (actions.length > 0) onDropActions?.(actions);
      return;
    }
    if (d.kind === "reorder") {
      const movedId = (d.payload as string[])[0];
      if (!movedId) return;
      // Compute descendants for self-drop prevention.
      const descendants = new Set<string>();
      const collect = (n: ComponentNode) => {
        descendants.add(n.id);
        n.children.forEach(collect);
      };
      const moved = findNode(tree, movedId);
      if (moved) collect(moved);

      const indicator = computeDropIndicator({
        tree,
        rects,
        pointer,
        containers: CONTAINERS,
      });
      if (!indicator) return;
      if (descendants.has(indicator.targetId)) return; // block drop into self/descendant

      if (indicator.betweenIndex != null) {
        onDropActions?.([
          {
            type: "MOVE",
            nodeId: movedId,
            newParentId: indicator.targetId,
            newIndex: indicator.betweenIndex,
          },
        ]);
        return;
      }
      if (indicator.edge === "center") {
        const target = findNode(tree, indicator.targetId);
        if (!target) return;
        onDropActions?.([
          {
            type: "MOVE",
            nodeId: movedId,
            newParentId: indicator.targetId,
            newIndex: target.children.length,
          },
        ]);
        return;
      }
      // Edge drops (top/right/bottom/left) — computeDropAction returns
      // INSERT / WRAP_WITH actions designed for fresh nodes from the palette,
      // not MOVE equivalents. v1 of reorder-drag treats edge drops as a
      // no-op; between-index and center drops cover the primary use cases.
      return;
    }
  };

  // While a drag session is active, track pointer moves to update the
  // visual indicators (hover outline, edge/between highlight). The actual
  // drop commit is handled via commitRef above — called by palette's onDragEnd.
  // biome-ignore lint/correctness/useExhaustiveDependencies: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
  useEffect(() => {
    if (!drag) {
      setHoverNodeId(null);
      setActiveEdge(null);
      setActiveIndicator(null);
      return;
    }
    const onMove = (e: PointerEvent) => {
      const pointer = { x: e.clientX, y: e.clientY };
      const el = document
        .elementFromPoint(pointer.x, pointer.y)
        ?.closest<HTMLElement>("[data-composer-id]");
      setHoverNodeId(el?.dataset.composerId ?? null);
      const indicator = computeDropIndicator({
        tree,
        rects,
        pointer,
        containers: CONTAINERS,
      });
      setActiveIndicator(indicator);
      setActiveEdge(indicator?.edge ?? null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        im.endDrag();
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag != null]);

  const isContainer = hoverNode ? CONTAINERS.has(hoverNode.type) : false;

  return (
    <div className="wui-composer__canvas" data-dragging={isDragging ? "true" : undefined}>
      <div className="wui-composer__stage-wrap" style={{ position: "relative", maxInlineSize }}>
        {/** biome-ignore lint/a11y/useKeyWithClickEvents: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked */}
        {/** biome-ignore lint/a11y/noStaticElementInteractions: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked */}
        {/** biome-ignore lint/a11y/useKeyWithMouseEvents: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked */}
        <div
          className="wui-composer__stage"
          ref={stageRef}
          data-preview={im.state.previewMode || undefined}
          data-theme={im.state.theme !== "auto" ? im.state.theme : undefined}
          style={{
            maxInlineSize,
            position: "relative",
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          onClick={onStageClick}
          onDoubleClick={onStageDoubleClick}
          onContextMenu={onStageContextMenu}
          onPointerDown={onStagePointerDown}
          onMouseOver={onStageMouseOver}
          onMouseLeave={onStageMouseLeave}
        >
          <Rulers
            enabled={im.state.rulers && !im.state.previewMode}
            stageRef={stageRef}
            zoom={im.state.zoom}
          />
          {tree.length === 0 && !isDragging ? <EmptyCanvas /> : null}
          <TreeErrorBoundary>{renderTree(tree)}</TreeErrorBoundary>
        </div>
        {/*
         * The overlay must NOT inherit the stage's scale() transform — we
         * render it as a sibling of the stage, positioned in the stage's
         * pre-scale coord space (which is how useComposerRects returns its
         * rects).
         */}
        <div
          className="wui-composer__overlay"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
          }}
        >
          {!im.state.previewMode && mouseHoverRect ? <HoverOutline rect={mouseHoverRect} /> : null}
          {!im.state.previewMode && selectedRect && <SelectionOutline rect={selectedRect} />}
          {!im.state.previewMode && drag && activeIndicator?.betweenIndex != null
            ? (() => {
                const parent = findNode(tree, activeIndicator.targetId);
                if (!parent) return null;
                const isRow =
                  (parent.props.direction as string) === "row" || parent.type === "Grid";
                return (
                  <BetweenDropIndicator
                    parent={parent}
                    index={activeIndicator.betweenIndex}
                    rects={rects}
                    isRow={isRow}
                  />
                );
              })()
            : null}
          {!im.state.previewMode && isDragging && hoverRect ? (
            <DropZones
              rect={hoverRect}
              isContainer={isContainer}
              onDrop={() => {}}
              activeEdge={activeEdge}
              onEdgeEnter={() => {}}
            />
          ) : null}
          {!im.state.previewMode && showChips && selectedNode && onUpdateProps ? (
            <LayoutChips
              node={selectedNode}
              onUpdate={(props) => onUpdateProps(selectedNode.id, props)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function HoverOutline({ rect }: { rect: Rect }) {
  return (
    <div
      className="wui-composer__hover-outline"
      style={{
        position: "absolute",
        insetBlockStart: rect.top,
        insetInlineStart: rect.left,
        inlineSize: rect.width,
        blockSize: rect.height,
        pointerEvents: "none",
      }}
      aria-hidden="true"
    />
  );
}

function EmptyCanvas() {
  return (
    <div className="wui-composer__empty" role="note">
      <svg
        className="wui-composer__empty-icon"
        viewBox="0 0 80 80"
        width="80"
        height="80"
        aria-hidden="true"
      >
        <rect
          x="12"
          y="12"
          width="56"
          height="56"
          rx="8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        <path
          d="M28 40h24M40 28v24"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <strong className="wui-composer__empty-title">Your canvas is empty</strong>
      <span className="wui-composer__empty-sub">Build anything — 65 components ready to drop.</span>
      <ol className="wui-composer__empty-steps" aria-label="Getting started">
        <li className="wui-composer__empty-step">
          <span className="wui-composer__empty-step-num" aria-hidden="true">
            1
          </span>
          <span className="wui-composer__empty-step-text">Pick a component from the palette</span>
        </li>
        <li className="wui-composer__empty-step">
          <span className="wui-composer__empty-step-num" aria-hidden="true">
            2
          </span>
          <span className="wui-composer__empty-step-text">Drop it on the canvas</span>
        </li>
        <li className="wui-composer__empty-step">
          <span className="wui-composer__empty-step-num" aria-hidden="true">
            3
          </span>
          <span className="wui-composer__empty-step-text">Edit props on the right</span>
        </li>
      </ol>
    </div>
  );
}

function BetweenDropIndicator({
  parent,
  index,
  rects,
  isRow,
}: {
  parent: ComponentNode;
  index: number;
  rects: Map<string, Rect>;
  isRow: boolean;
}) {
  const prev = parent.children[index - 1];
  const curr = parent.children[index];
  const rPrev = prev ? (rects.get(prev.id) ?? null) : null;
  const rCurr = curr ? (rects.get(curr.id) ?? null) : null;
  if (!rPrev && !rCurr) return null;
  const style: React.CSSProperties = isRow
    ? {
        position: "absolute",
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        top: rPrev?.top ?? rCurr!.top,
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        left: rPrev ? rPrev.left + rPrev.width : rCurr!.left,
        width: 2,
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        height: rPrev?.height ?? rCurr!.height,
        background: "var(--wui-color-primary)",
        borderRadius: 2,
        pointerEvents: "none",
      }
    : {
        position: "absolute",
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        top: rPrev ? rPrev.top + rPrev.height : rCurr!.top,
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        left: rPrev?.left ?? rCurr!.left,
        height: 2,
        // biome-ignore lint/style/noNonNullAssertion: baseline 2026-12-16: was here before the linter; settle it when this code is next reworked
        width: rPrev?.width ?? rCurr!.width,
        background: "var(--wui-color-primary)",
        borderRadius: 2,
        pointerEvents: "none",
      };
  return <div className="wui-composer__between-drop" style={style} aria-hidden="true" />;
}

function findNode(tree: ComponentNode[], id: string): ComponentNode | null {
  for (const n of tree) {
    if (n.id === id) return n;
    const inner = findNode(n.children, id);
    if (inner) return inner;
  }
  return null;
}
