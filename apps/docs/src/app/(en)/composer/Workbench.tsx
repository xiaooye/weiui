"use client";

import {
  type Command,
  type Component,
  type Destination,
  dropAt,
  type Editor,
  type Issue,
  isDrag,
  type Language,
  type LayerStep,
  type Point,
  stepLayer,
} from "@weiui/composer-engine";
import { type KeyboardEvent, type PointerEvent, useCallback, useRef, useState } from "react";
import { messagesOf } from "../../../i18n";
import { Canvas } from "./Canvas";
import { Inspector } from "./Inspector";
import { Layers } from "./Layers";
import {
  type Edge,
  editsText,
  intoEnd,
  layerDrop,
  measureBoxes,
  nodeOf,
  stretchRoot,
} from "./model";
import { Palette } from "./Palette";

export interface CommitOptions {
  /** What the status line says happened; nothing for a field change. */
  verb?: string;
  /** The node to select afterwards. */
  select?: string;
}

interface Props {
  editor: Editor;
  locale: Language;
  commit(commands: readonly Command[], options?: CommitOptions): Issue | undefined;
  select(id: string): void;
  add(component: Component, at?: Destination): void;
  notify(text: string): void;
}

type Source = { component: Component } | { id: string };
type Drop =
  | { where: "canvas"; at: Destination }
  | { where: "layers"; at: Destination; row: string; edge: Edge };

const arrows: Readonly<Record<string, LayerStep>> = {
  ArrowUp: "previous",
  ArrowDown: "next",
  ArrowLeft: "parent",
  ArrowRight: "child",
};

/** Palette, canvas, layer tree and inspector, with the one pointer gesture they share. */
export function Workbench({ editor, locale, commit, select, add, notify }: Props) {
  const t = messagesOf(locale).composer;
  const { doc, selected } = editor;
  const surface = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<Drop>();
  const dragged = useRef(false);
  const [hidden, setHidden] = useState(false);
  const [editing, setEditing] = useState<string>();
  const restore = useRef<HTMLElement | null>(null);

  function locate(point: Point, source: Source): Drop | undefined {
    const element = document.elementFromPoint(point.x, point.y);
    const stage = surface.current;
    const moving = "id" in source ? source.id : undefined;
    const adding = "component" in source ? source.component : undefined;
    if (stage && element && stage.contains(element)) {
      const boxes = stretchRoot(measureBoxes(stage), doc.root, stage.getBoundingClientRect());
      const rtl = getComputedStyle(stage).direction === "rtl";
      const at = dropAt(doc, boxes, point, moving, rtl, adding);
      return at && { where: "canvas", at };
    }
    const row = element?.closest<HTMLElement>("[data-layer]");
    const id = row?.dataset.layer;
    if (row && id) {
      const rect = row.getBoundingClientRect();
      const found = layerDrop(doc, id, (point.y - rect.top) / rect.height, moving, adding);
      return found && { where: "layers", ...found, row: id };
    }
    return undefined;
  }

  function press(e: PointerEvent, source: Source, selectOnClick: boolean) {
    if (!e.isPrimary || e.button !== 0 || editing) return;
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    let last: Drop | undefined;
    dragged.current = false;
    if (selectOnClick) e.preventDefault();
    const stop = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      setDrop(undefined);
    };
    const onMove = (event: globalThis.PointerEvent) => {
      const point = { x: event.clientX, y: event.clientY };
      moved ||= isDrag(start, point);
      if (!moved) return;
      dragged.current = true;
      last = locate(point, source);
      setDrop(last);
    };
    const onUp = (event: globalThis.PointerEvent) => {
      stop();
      if (!moved) {
        if (selectOnClick && "id" in source) {
          select(source.id);
          (e.target as HTMLElement | null)?.closest<HTMLElement>("[tabindex]")?.focus();
        }
        return;
      }
      const target = locate({ x: event.clientX, y: event.clientY }, source) ?? last;
      if (!target) {
        notify(t.noDrop);
        return;
      }
      if ("id" in source)
        commit([{ type: "move", id: source.id, at: target.at }], {
          verb: t.moved,
          select: source.id,
        });
      else add(source.component, target.at);
    };
    const onCancel = () => {
      stop();
      dragged.current = moved;
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      moved = false;
      onCancel();
      dragged.current = true;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
  }

  function beginEdit(id: string) {
    const node = nodeOf(doc, id);
    if (!node || !editsText(node)) {
      notify(t.noText);
      return;
    }
    if (id === selected && hidden) {
      notify(t.editHidden);
      return;
    }
    restore.current =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : null;
    if (id !== selected) select(id);
    setEditing(id);
  }

  function step(direction: LayerStep, move: boolean) {
    const command = stepLayer(editor, direction, move);
    if (!command) {
      if (move) notify(direction === "child" ? t.noContainer : t.noMove);
      return;
    }
    if (command.type === "select") select(command.id);
    else commit([command], { verb: t.moved, select: selected });
  }

  /** The keys the canvas and the layer tree share. */
  function nodeKeys(e: KeyboardEvent, where: "canvas" | "layers") {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey) return;
    if (where === "canvas" && e.target !== e.currentTarget) return;
    if (e.key === "F2") {
      e.preventDefault();
      beginEdit(selected);
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      if (selected === doc.root) notify(t.rootNote);
      else commit([{ type: "remove", id: selected }], { verb: t.removed });
      return;
    }
    const direction = arrows[e.key];
    if (where === "canvas" && direction && !e.shiftKey) {
      e.preventDefault();
      step(direction, e.altKey);
    }
  }

  const onHidden = useCallback((value: boolean) => setHidden(value), []);
  const node = nodeOf(doc, selected);
  return (
    <div className="wc-layout" data-dragging={drop ? "" : undefined}>
      <aside className="wc-panel wc-start" aria-label={t.palette}>
        <Palette
          doc={doc}
          selected={selected}
          locale={locale}
          dragged={() => dragged.current}
          onPress={(e, component) => press(e, { component }, false)}
          onAdd={(component, into) => {
            const host = into ? nodeOf(doc, into) : undefined;
            add(component, host ? intoEnd(doc, host, component) : undefined);
          }}
        />
      </aside>
      <div className="wc-board">
        <Canvas
          doc={doc}
          selected={selected}
          locale={locale}
          surface={surface}
          drop={drop?.where === "canvas" ? drop.at : undefined}
          editing={editing}
          onPress={(e, id) => press(e, { id }, true)}
          onEdit={beginEdit}
          onHidden={onHidden}
          onKeyDown={(e) => nodeKeys(e, "canvas")}
          onEditDone={(value) => {
            const id = editing;
            setEditing(undefined);
            if (id && value !== undefined && value !== nodeOf(doc, id)?.children)
              commit([{ type: "text", id, value }], { verb: t.updated, select: id });
            const back = restore.current;
            restore.current = null;
            requestAnimationFrame(() => back?.isConnected && back.focus());
          }}
        />
      </div>
      <aside className="wc-panel wc-end" aria-label={t.structure}>
        <Layers
          doc={doc}
          selected={selected}
          locale={locale}
          drop={drop?.where === "layers" ? { row: drop.row, edge: drop.edge } : undefined}
          onSelect={select}
          onStep={step}
          onPress={(e, id) => press(e, { id }, false)}
          onKeyDown={(e) => nodeKeys(e, "layers")}
          dragged={() => dragged.current}
        />
        {node && (
          <Inspector
            key={node.id}
            doc={doc}
            node={node}
            locale={locale}
            hidden={hidden}
            commit={(commands) => commit(commands, { select: node.id })}
          />
        )}
      </aside>
    </div>
  );
}
