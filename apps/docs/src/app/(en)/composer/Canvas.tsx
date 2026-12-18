"use client";

import {
  type Box,
  type Document as DesignDocument,
  type Destination,
  type Language,
  revisionOf,
  rules,
} from "@weiui/composer-engine";
import type { GenDocumentInput } from "@weiui/genui";
import { GenUI } from "@weiui/genui/react";
import { standardComponents } from "@weiui/genui/react/standard";
import { Textarea } from "@weiui/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { format, messagesOf } from "../../../i18n";
import {
  dropLine,
  hitAt,
  measureBoxes,
  nodeOf,
  revealed,
  stretchRoot,
  textOf,
  within,
} from "./model";

interface Layout {
  key: string;
  /** Boxes relative to the surface, so they move with it when the board scrolls. */
  boxes: Map<string, Box>;
  rtl: boolean;
  signature: string;
}

interface Props {
  doc: DesignDocument;
  selected: string;
  locale: Language;
  surface: RefObject<HTMLDivElement | null>;
  drop?: Destination;
  editing?: string;
  onEditDone(value: string | undefined): void;
  onPress(e: PointerEvent, id: string): void;
  onEdit(id: string): void;
  onHidden(hidden: boolean): void;
  onKeyDown(e: KeyboardEvent): void;
}

// Measured geometry is physical: the overlay is placed with the same physical offsets.
const style = (box: Box) => ({
  left: box.left,
  top: box.top,
  width: Math.max(0, box.right - box.left),
  height: Math.max(0, box.bottom - box.top),
});

/**
 * The design, drawn by GenUI's own React renderer and inert; one overlay above it hit-tests the
 * pointer against the measured boxes and draws selection, hover and the drop indicator.
 */
export function Canvas({
  doc,
  selected,
  locale,
  surface,
  drop,
  editing,
  onEditDone,
  onPress,
  onEdit,
  onHidden,
  onKeyDown,
}: Props) {
  const t = messagesOf(locale).composer;
  const design = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState<string>();
  const active =
    reveal && nodeOf(doc, reveal) && within(doc, selected, reveal) ? reveal : undefined;
  const shown = useMemo(() => (active ? revealed(doc, active) : doc), [doc, active]);
  const key = useMemo(() => revisionOf(shown), [shown]);
  const [layout, setLayout] = useState<Layout>();
  const [hover, setHover] = useState<string>();

  const measure = useCallback(() => {
    const element = surface.current;
    if (!element || !design.current) return;
    const origin = element.getBoundingClientRect();
    const boxes = new Map<string, Box>();
    for (const [id, box] of measureBoxes(design.current)) {
      boxes.set(id, {
        left: box.left - origin.left,
        top: box.top - origin.top,
        right: box.right - origin.left,
        bottom: box.bottom - origin.top,
      });
    }
    const rtl = getComputedStyle(element).direction === "rtl";
    const signature = `${key}|${rtl}|${[...boxes]
      .map(([id, b]) => `${id}:${b.left},${b.top},${b.right},${b.bottom}`)
      .join(";")}`;
    setLayout((last) => (last?.signature === signature ? last : { key, boxes, rtl, signature }));
  }, [key, surface]);

  useLayoutEffect(() => {
    measure();
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [measure]);
  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    // Where there is no ResizeObserver (a test's DOM), a window resize still measures again.
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule);
    if (surface.current) resize?.observe(surface.current);
    if (design.current) resize?.observe(design.current);
    const mutation = new MutationObserver(schedule);
    if (design.current)
      mutation.observe(design.current, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    window.addEventListener("resize", schedule);
    design.current?.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", schedule);
      design.current?.removeEventListener("scroll", schedule, true);
    };
  }, [measure, surface]);

  const current = layout?.key === key ? layout : undefined;
  // A node with no box: show it by starting its owners where it is, or say it is not visible.
  useEffect(() => {
    if (!current) return;
    const visible = current.boxes.has(selected);
    if (!visible && reveal !== selected && revealed(doc, selected) !== doc) {
      setReveal(selected);
      return;
    }
    onHidden(!visible);
  }, [current, selected, doc, reveal, onHidden]);

  const scrolled = useRef<string>(undefined);
  useEffect(() => {
    if (!current?.boxes.has(selected) || scrolled.current === selected) return;
    scrolled.current = selected;
    design.current
      ?.querySelector(`[data-genui-node="${CSS.escape(selected)}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current, selected]);

  const hit = (e: { clientX: number; clientY: number }) => {
    const element = surface.current;
    if (!element || !design.current) return undefined;
    const stage = element.getBoundingClientRect();
    const boxes = stretchRoot(measureBoxes(design.current), doc.root, stage);
    return hitAt(doc, boxes, { x: e.clientX, y: e.clientY });
  };

  const field = useRef<HTMLTextAreaElement>(null);
  const editingNode = editing ? nodeOf(doc, editing) : undefined;
  useEffect(() => {
    if (!editing) return;
    field.current?.focus();
    field.current?.select();
  }, [editing]);
  const finish = (value: string | undefined) => {
    if (!field.current) return;
    field.current = null;
    onEditDone(value);
  };

  const boxes = current?.boxes;
  const selectedBox = boxes?.get(selected);
  const hoverBox = hover && hover !== selected ? boxes?.get(hover) : undefined;
  const target = drop && boxes ? dropLine(doc, boxes, drop, current?.rtl ?? false) : undefined;
  const dropParent = drop && nodeOf(doc, drop.parent);
  const editBox = editing ? boxes?.get(editing) : undefined;
  return (
    <div
      role="application"
      aria-roledescription={t.canvas}
      aria-label={t.canvas}
      aria-describedby="wc-canvas-hint"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the canvas is a widget with its own keyboard model (arrows select, Alt + arrows move, F2 edits, Delete removes) over an inert design
      tabIndex={0}
      className="wc-stage"
      onKeyDown={onKeyDown}
    >
      <p id="wc-canvas-hint" className="wc-visually-hidden">
        {t.canvasHint}
      </p>
      <div ref={surface} className="wc-surface">
        <div ref={design} className="wc-design" inert>
          <GenUI
            key={key}
            catalog={rules}
            components={standardComponents}
            // A design document is GenUI's own format; only its arrays are typed read-only.
            document={shown as GenDocumentInput}
            politeness="off"
            locale={locale}
          />
        </div>
        <div
          className="wc-overlay"
          aria-hidden="true"
          onPointerDown={(e) => {
            const id = hit(e);
            if (id) onPress(e, id);
          }}
          onPointerMove={(e) => {
            if (e.buttons) return;
            const id = hit(e);
            setHover((last) => (last === id ? last : id));
          }}
          onPointerLeave={() => setHover(undefined)}
          onDoubleClick={(e) => {
            const id = hit(e);
            if (id) onEdit(id);
          }}
        >
          {hoverBox && <div className="wc-hover" style={style(hoverBox)} />}
          {selectedBox && (
            <div className="wc-selection" style={style(selectedBox)}>
              <span className="wc-tag">{nodeOf(doc, selected)?.component}</span>
            </div>
          )}
          {target && (
            <div className="wc-drop" style={style(target.box)}>
              <span className="wc-tag">
                {format(t.dropInto, {
                  component: dropParent?.component ?? "",
                  position: (drop?.index ?? 0) + 1,
                })}
              </span>
            </div>
          )}
          {target?.line && <div className="wc-line" style={style(target.line)} />}
        </div>
        {editingNode && (
          <Textarea
            ref={field}
            className="wc-inline-edit"
            style={
              editBox
                ? {
                    left: editBox.left,
                    top: editBox.top,
                    minInlineSize: Math.max(160, editBox.right - editBox.left),
                    minBlockSize: Math.max(44, editBox.bottom - editBox.top),
                  }
                : undefined
            }
            rows={1}
            aria-label={format(t.editText, { component: editingNode.component })}
            aria-describedby="wc-edit-hint"
            defaultValue={textOf(editingNode) ?? ""}
            onBlur={(e) => finish(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              e.stopPropagation();
              if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) {
                e.preventDefault();
                finish(e.key === "Escape" ? undefined : e.currentTarget.value);
              }
            }}
          />
        )}
        {editingNode && (
          <p id="wc-edit-hint" className="wc-visually-hidden">
            {t.editHint}
          </p>
        )}
      </div>
    </div>
  );
}
