"use client";

import {
  type Command,
  type Component,
  catalog,
  components,
  type Document as DesignDocument,
  type Destination,
  dropAt,
  isContainer,
  isDrag,
  type Point,
  type RenderNode,
} from "@weiui/composer-engine";
import { Button, Textarea } from "@weiui/react";
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { parts } from "../../../generated/composer/react";
import { messagesOf } from "../../../i18n";

type Source = { component: Component } | { id: string };
interface Gesture {
  source: Source;
  start: Point;
  pointer: number;
  moved: boolean;
}
interface Props {
  doc: DesignDocument;
  plan: RenderNode;
  selected: string;
  zh: boolean;
  run(command: Command): void;
  onSelect(id: string): void;
  onInsert(component: Component, at?: Destination): void;
  onMove(id: string, at: Destination): void;
  layers: ReactNode;
  inspector: ReactNode;
}

function content(node: RenderNode, children: ReactNode) {
  const Part = parts[node.component];
  if (node.checked !== undefined) return <Part {...node.props} defaultChecked={node.checked} />;
  return <Part {...node.props}>{isContainer(node.component) ? children : node.text}</Part>;
}

export function Canvas({
  doc,
  plan,
  selected,
  zh,
  run,
  onSelect,
  onInsert,
  onMove,
  layers,
  inspector,
}: Props) {
  const stage = useRef<HTMLElement>(null);
  const t = messagesOf(zh ? "zh" : "en").composer;
  const [editing, setEditing] = useState<string>();
  const input = useRef<HTMLTextAreaElement>(null);
  const restore = useRef<HTMLElement | null>(null);
  const gesture = useRef<Gesture | null>(null);
  function beginEdit(id: string) {
    const node = doc.nodes.find((item) => item.id === id);
    if (!node || catalog[node.component].children !== "text") return;
    restore.current =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : stage.current;
    setEditing(id);
  }
  useEffect(() => {
    if (!editing) return;
    input.current?.focus();
    input.current?.select();
  }, [editing]);
  function finishEdit(commit: boolean, refocus: boolean) {
    const field = input.current;
    if (!field || !editing) return;
    input.current = null;
    if (commit) run({ type: "text", id: editing, value: field.value });
    setEditing(undefined);
    if (refocus) restore.current?.focus();
  }
  const [target, setTarget] = useState<Destination>();
  const suppressClick = useRef(false);
  const locate = (e: PointerEvent, source: Source) => {
    if (!stage.current) return;
    const boxes = new Map<string, DOMRect>();
    for (const element of stage.current.querySelectorAll<HTMLElement>("[data-node]")) {
      if (element.dataset.node) boxes.set(element.dataset.node, element.getBoundingClientRect());
    }
    return dropAt(
      doc,
      boxes,
      { x: e.clientX, y: e.clientY },
      "id" in source ? source.id : undefined,
      getComputedStyle(stage.current).direction === "rtl",
      "component" in source ? source.component : undefined,
    );
  };
  const start = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return;
    if (e.target.closest("textarea")) return;
    const handle = e.target.closest<HTMLElement>("[data-node],[data-add]");
    if (!handle) return;
    const source: Source = handle.dataset.node
      ? { id: handle.dataset.node }
      : { component: handle.dataset.add as Component };
    handle.setPointerCapture(e.pointerId);
    suppressClick.current = false;
    gesture.current = {
      source,
      start: { x: e.clientX, y: e.clientY },
      pointer: e.pointerId,
      moved: false,
    };
  };
  const move = (e: PointerEvent) => {
    const drag = gesture.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    drag.moved ||= isDrag(drag.start, { x: e.clientX, y: e.clientY });
    if (drag.moved) setTarget(locate(e, drag.source));
  };
  const cancel = () => {
    if (gesture.current) suppressClick.current = true;
    gesture.current = null;
    setTarget(undefined);
  };
  const finish = (e: PointerEvent) => {
    const drag = gesture.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const { source, moved } = drag;
    cancel();
    suppressClick.current = moved;
    if (!moved) {
      if ("id" in source) onSelect(source.id);
      return;
    }
    const at = locate(e, source);
    if (!at) return;
    if ("id" in source) onMove(source.id, at);
    else onInsert(source.component, at);
  };
  function draw(node: RenderNode, marker?: string): ReactNode {
    const stack = isContainer(node.component);
    const position = target?.parent === node.id ? target.index : undefined;
    const axis = node.props.direction === "row" ? "inline" : "block";
    return (
      <div
        key={node.id}
        data-node={node.id}
        data-insertion={marker}
        data-selected={selected === node.id || undefined}
        data-stack={stack || undefined}
        data-receive={position !== undefined || undefined}
      >
        {editing === node.id ? (
          <Textarea
            ref={input}
            rows={2}
            aria-label={`${t.editText} · ${node.component}`}
            defaultValue={node.text ?? ""}
            onBlur={() => finishEdit(true, false)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) {
                e.preventDefault();
                e.stopPropagation();
                finishEdit(e.key !== "Escape", true);
              }
            }}
          />
        ) : (
          <div key={String(node.checked)} inert={!stack} className="wc-design-content">
            {content(
              node,
              node.children.length ? (
                node.children.map((child, index) =>
                  draw(
                    child,
                    index === position
                      ? `${axis}-start`
                      : position === node.children.length && index + 1 === position
                        ? `${axis}-end`
                        : undefined,
                  ),
                )
              ) : (
                <span className="wc-empty">{t.drop}</span>
              ),
            )}
          </div>
        )}
        {position !== undefined && (
          <span className="wc-position">
            {t.insertAt} {position + 1}
          </span>
        )}
      </div>
    );
  }
  return (
    <div
      className="wc-layout"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onKeyDownCapture={(e) => {
        if (e.key === "Escape") cancel();
        if (
          e.key === "F2" &&
          !editing &&
          !e.nativeEvent.isComposing &&
          e.target instanceof Element &&
          !e.target.closest('input,textarea,[role="combobox"]')
        ) {
          e.preventDefault();
          beginEdit(selected);
        }
      }}
    >
      <aside className="wc-panel wui-tool-palette" aria-label={t.palette}>
        <h2>{t.components}</h2>
        <div className="wc-palette">
          {components.map((name) => (
            <Button
              key={name}
              variant="outline"
              data-add={name}
              onClick={(e) => {
                if (!suppressClick.current || e.detail === 0) onInsert(name);
              }}
            >
              <span aria-hidden="true">＋</span>
              {name}
            </Button>
          ))}
        </div>
        {layers}
      </aside>
      <div className="wc-board">
        <section
          ref={stage}
          tabIndex={-1}
          aria-label={t.canvas}
          className="wui-composer__stage"
          onDoubleClick={(event) => {
            if (!(event.target instanceof Element) || editing) return;
            const id = event.target.closest<HTMLElement>("[data-node]")?.dataset.node;
            if (id) beginEdit(id);
          }}
        >
          {draw(plan)}
        </section>
      </div>
      <aside className="wc-panel" aria-label={t.properties}>
        {inspector}
      </aside>
    </div>
  );
}
