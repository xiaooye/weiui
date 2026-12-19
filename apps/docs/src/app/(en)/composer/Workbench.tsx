"use client";

import {
  type Change,
  type Command,
  type Component,
  childrenOf,
  type Destination,
  dropAt,
  type Editor,
  type Issue,
  isDrag,
  type Language,
  type LayerStep,
  type Point,
  refuse,
  stepLayer,
} from "@weiui/composer-engine";
import { Button, Input } from "@weiui/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { format, messagesOf } from "../../../i18n";
import { Canvas } from "./Canvas";
import { Inspector } from "./Inspector";
import { Layers } from "./Layers";
import {
  clampZoom,
  type Edge,
  editsText,
  extended,
  intoEnd,
  layerDrop,
  measureBoxes,
  moveAll,
  nodeOf,
  stepAll,
  stretchRoot,
  toggled,
  type View,
  WIDTH,
  zoomStep,
} from "./model";
import { Palette } from "./Palette";

export interface CommitOptions {
  /** What the status line says happened; nothing for a field change. */
  verb?: string;
  /** The node to select afterwards. */
  select?: string;
  /** The nodes to select afterwards, from what the batch changed (the first one primary). */
  pick?: (changes: readonly Change[]) => string[];
  /** What the status line says before the engine's reason when the batch is refused. */
  refusal?: string;
}

export interface Modifiers {
  /** Shift: from the selection to here. */
  extend?: boolean;
  /** Ctrl or ⌘: add or take out. */
  toggle?: boolean;
}

interface Props {
  editor: Editor;
  /** The selected nodes, the editor's `selected` first. */
  selection: readonly string[];
  locale: Language;
  view: View;
  /** Whether the design's theme applies to the canvas. */
  themed?: boolean;
  /** Nodes the last load changed, outlined until its panel closes. */
  marked: readonly string[];
  onView(next: Partial<View>, note?: string): void;
  onZoom(zoom: number): void;
  commit(commands: readonly Command[], options?: CommitOptions): Issue | undefined;
  choose(ids: readonly string[], verb?: string): void;
  select(id: string): void;
  add(component: Component, at?: Destination): void;
  remove(): void;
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
/** How long a finger rests on a node before it lifts it: shorter is a tap, moving is a pan. */
const HOLD = 300;
const widths = { phone: 390, tablet: 820, desktop: 1280 } as const;

function Choices<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: Readonly<Record<T, string>>;
  onChange(value: T): void;
}) {
  return (
    <fieldset className="wc-choices">
      <legend className="wc-label">{legend}</legend>
      <div className="wc-row">
        {(Object.keys(options) as T[]).map((key) => (
          <Button
            key={key}
            size="sm"
            variant={key === value ? "soft" : "ghost"}
            aria-pressed={key === value}
            onClick={() => onChange(key)}
          >
            {options[key]}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

/** Palette, canvas, layer tree and inspector, with the one pointer gesture they share. */
export function Workbench({
  editor,
  selection,
  locale,
  view,
  themed,
  marked,
  onView,
  onZoom,
  commit,
  choose,
  select,
  add,
  remove,
  notify,
}: Props) {
  const t = messagesOf(locale).composer;
  const { doc, selected } = editor;
  const surface = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const layout = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<Drop>();
  const dragged = useRef(false);
  /** A drag really started: from here on a finger moves the node, not the page. */
  const lifted = useRef(false);
  const [lift, setLift] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [editing, setEditing] = useState<string>();
  const restore = useRef<HTMLElement | null>(null);

  // Touch moves pan the page until a drag has started; then they belong to the drag. A listener
  // that is always there (not one added mid-gesture) is what the browser asks before it pans.
  useEffect(() => {
    const element = layout.current;
    if (!element) return;
    const block = (event: TouchEvent) => {
      if (lifted.current && event.cancelable) event.preventDefault();
    };
    element.addEventListener("touchmove", block, { passive: false });
    return () => element.removeEventListener("touchmove", block);
  }, []);

  function locate(point: Point, source: Source): Drop | undefined {
    const element = document.elementFromPoint(point.x, point.y);
    const stage = surface.current;
    const moving = "id" in source ? source.id : undefined;
    const adding = "component" in source ? source.component : undefined;
    if (stage && element && stage.contains(element)) {
      const boxes = stretchRoot(measureBoxes(stage), doc.root, stage.getBoundingClientRect());
      const frame = stage.querySelector(".wc-frame") ?? stage;
      const rtl = getComputedStyle(frame).direction === "rtl";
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

  /** A click on a node: select it, or with Shift or Ctrl/⌘ grow or shrink the selection. */
  function pick(id: string, modifiers: Modifiers = {}) {
    if (modifiers.toggle) {
      const next = toggled(selection, id);
      choose(next.length ? next : [id]);
    } else if (modifiers.extend) choose(extended(doc, selection, id));
    else select(id);
  }

  /**
   * Why nothing took a drop: the engine's reason for the node under the pointer (a layer row, or
   * a node of the design), as a drop into its end would hear it; else that nothing here takes it.
   */
  function refusal(event: globalThis.PointerEvent, source: Source): string {
    const under = document
      .elementsFromPoint(event.clientX, event.clientY)
      .map(
        (element) =>
          element.closest<HTMLElement>("[data-layer]")?.dataset.layer ??
          element.closest<HTMLElement>(".wc-design [data-genui-node]")?.dataset.genuiNode,
      )
      .find((id) => id !== undefined && nodeOf(doc, id) !== undefined);
    const host = under === undefined ? undefined : nodeOf(doc, under);
    if (!host) return t.noDrop;
    const at = { parent: host.id, index: childrenOf(host).length };
    const issue = refuse(
      doc,
      "id" in source
        ? { type: "move", id: source.id, at }
        : { type: "insert", component: source.component, at },
    );
    return issue ? `${t.noDrop} ${issue.message}` : t.noDrop;
  }

  /**
   * A press on a node, a palette entry or a layer row. A mouse or a pen drags at once; a finger
   * taps (selects) or pans unless it rests on the node for a moment first, or presses the
   * selection's drag handle.
   */
  function press(e: PointerEvent, source: Source, selectOnClick: boolean, handle = false) {
    if (!e.isPrimary || e.button !== 0 || editing) return;
    const touch = e.pointerType === "touch";
    const modifiers = { extend: e.shiftKey, toggle: e.ctrlKey || e.metaKey };
    if (selectOnClick && "id" in source && (modifiers.extend || modifiers.toggle)) {
      e.preventDefault();
      pick(source.id, modifiers);
      (e.target as HTMLElement | null)?.closest<HTMLElement>("[tabindex]")?.focus();
      return;
    }
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    let armed = !touch || handle;
    let last: Drop | undefined;
    dragged.current = false;
    if (selectOnClick && !touch) e.preventDefault();
    const arm = () => {
      armed = true;
      lifted.current = true;
      setLift(true);
    };
    if (handle) arm();
    const timer = armed ? 0 : window.setTimeout(arm, HOLD);
    const stop = () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("contextmenu", onMenu);
      lifted.current = false;
      setLift(false);
      setDrop(undefined);
    };
    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== e.pointerId) return;
      const point = { x: event.clientX, y: event.clientY };
      if (!armed) {
        // The finger moved before it rested: the page pans, nothing is dragged.
        if (isDrag(start, point)) stop();
        return;
      }
      moved ||= isDrag(start, point);
      if (!moved) return;
      dragged.current = true;
      last = locate(point, source);
      setDrop(last);
    };
    const onUp = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== e.pointerId) return;
      stop();
      if (!moved) {
        if (selectOnClick && "id" in source) {
          pick(source.id);
          (e.target as HTMLElement | null)?.closest<HTMLElement>("[tabindex]")?.focus();
        }
        return;
      }
      const target = locate({ x: event.clientX, y: event.clientY }, source) ?? last;
      if (!target) {
        notify(refusal(event, source));
        return;
      }
      if ("id" in source) {
        const group = selection.length > 1 && selection.includes(source.id);
        commit(
          group
            ? moveAll(doc, selection, target.at)
            : [{ type: "move", id: source.id, at: target.at }],
          { verb: t.moved, select: source.id },
        );
      } else add(source.component, target.at);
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
    // A held finger opens no context menu once it has lifted a node.
    const onMenu = (event: Event) => {
      if (armed && touch) event.preventDefault();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("contextmenu", onMenu);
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

  function step(direction: LayerStep, move: boolean, extend = false) {
    if (move && selection.length > 1) {
      const list = stepAll(doc, selection, direction);
      if (!list) notify(direction === "child" ? t.noContainer : t.noMove);
      else commit(list, { verb: t.moved, select: selected });
      return;
    }
    const command = stepLayer(editor, direction, move);
    if (!command) {
      if (move) notify(direction === "child" ? t.noContainer : t.noMove);
      return;
    }
    if (command.type === "select") {
      if (!extend) select(command.id);
      else if (selection.includes(command.id))
        choose([command.id, ...selection.filter((id) => id !== selected && id !== command.id)]);
      else choose([command.id, ...selection]);
    } else commit([command], { verb: t.moved, select: selected });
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
      remove();
      return;
    }
    const direction = arrows[e.key];
    if (where === "canvas" && direction) {
      if (e.shiftKey && (direction === "parent" || direction === "child")) return;
      e.preventDefault();
      step(direction, e.altKey, e.shiftKey);
    }
  }

  /** The board's width for the design, its padding and the resize handle aside. */
  const available = () => {
    const element = board.current;
    if (!element) return 0;
    const style = getComputedStyle(element);
    return (
      element.clientWidth -
      Number.parseFloat(style.paddingInlineStart) -
      Number.parseFloat(style.paddingInlineEnd) -
      48
    );
  };
  const designWidth = () =>
    view.width === "fit" ? Math.max(WIDTH.min, available() / view.zoom) : view.width;

  const onHidden = useCallback((value: boolean) => setHidden(value), []);
  const nodes = selection.flatMap((id) => {
    const node = nodeOf(doc, id);
    return node ? [node] : [];
  });
  const widthName = (Object.keys(widths) as (keyof typeof widths)[]).find(
    (key) => widths[key] === view.width,
  );
  const [typedWidth, setTypedWidth] = useState("");
  useEffect(() => setTypedWidth(view.width === "fit" ? "" : String(view.width)), [view.width]);
  const setWidth = (width: View["width"]) =>
    onView(
      { width },
      width === "fit" ? t.widthFits : format(t.widthIs, { value: Math.round(width) }),
    );
  const percent = Math.round(view.zoom * 100);
  const bar: ReactNode = (
    <section className="wc-viewbar" aria-label={t.surface}>
      <fieldset className="wc-choices">
        <legend className="wc-label">{t.zoom}</legend>
        <div className="wc-row">
          <Button
            size="sm"
            variant="ghost"
            aria-label={t.zoomOut}
            disabled={view.zoom <= 0.25}
            onClick={() => onZoom(zoomStep(view.zoom, false))}
          >
            −
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={format(t.zoomReset, { value: percent })}
            onClick={() => onZoom(1)}
          >
            <span data-zoom={percent}>{percent}%</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={t.zoomIn}
            disabled={view.zoom >= 4}
            onClick={() => onZoom(zoomStep(view.zoom, true))}
          >
            +
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              // A design that fits the board fills it at 100 %; a set width is scaled to fit.
              onZoom(view.width === "fit" ? 1 : clampZoom(available() / view.width))
            }
          >
            {t.zoomFit}
          </Button>
        </div>
      </fieldset>
      <fieldset className="wc-choices">
        <legend className="wc-label">{t.width}</legend>
        <div className="wc-row">
          {(Object.keys(widths) as (keyof typeof widths)[]).map((key) => (
            <Button
              key={key}
              size="sm"
              variant={widthName === key ? "soft" : "ghost"}
              aria-pressed={widthName === key}
              onClick={() => setWidth(widths[key])}
            >
              {`${t.widths[key]} ${widths[key]}`}
            </Button>
          ))}
          <Button
            size="sm"
            variant={view.width === "fit" ? "soft" : "ghost"}
            aria-pressed={view.width === "fit"}
            onClick={() => setWidth("fit")}
          >
            {t.widths.fit}
          </Button>
          <Input
            className="wc-width"
            type="number"
            aria-label={t.widthPixels}
            min={WIDTH.min}
            max={WIDTH.max}
            value={typedWidth}
            placeholder={String(Math.round(designWidth() || 0))}
            onValueChange={setTypedWidth}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              const value = Number(typedWidth);
              if (Number.isFinite(value) && value > 0)
                setWidth(Math.min(WIDTH.max, Math.max(WIDTH.min, Math.round(value))));
            }}
            onBlur={() => {
              const value = Number(typedWidth);
              if (typedWidth && Number.isFinite(value) && value > 0 && value !== view.width)
                setWidth(Math.min(WIDTH.max, Math.max(WIDTH.min, Math.round(value))));
            }}
          />
        </div>
      </fieldset>
      <Choices
        legend={t.theme}
        value={view.theme}
        options={t.themes}
        onChange={(theme) =>
          onView({ theme }, format(t.settingIs, { setting: t.theme, value: t.themes[theme] }))
        }
      />
      <Choices
        legend={t.direction}
        value={view.dir}
        options={t.directions}
        onChange={(dir) =>
          onView({ dir }, format(t.settingIs, { setting: t.direction, value: t.directions[dir] }))
        }
      />
      <Choices
        legend={t.density}
        value={view.density}
        options={t.densities}
        onChange={(density) =>
          onView(
            { density },
            format(t.settingIs, { setting: t.density, value: t.densities[density] }),
          )
        }
      />
    </section>
  );
  return (
    <div
      ref={layout}
      className="wc-layout wc-workbench"
      data-dragging={drop ? "" : undefined}
      data-lifted={lift ? "" : undefined}
    >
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
      <div className="wc-board-area">
        {bar}
        <Canvas
          doc={doc}
          selection={selection}
          locale={locale}
          view={view}
          themed={themed}
          marked={marked}
          surface={surface}
          board={board}
          drop={drop?.where === "canvas" ? drop.at : undefined}
          editing={editing}
          onPress={(e, id, handle) => press(e, { id }, true, handle)}
          onPick={pick}
          onMarquee={(ids, more) =>
            choose(more ? [...ids, ...selection.filter((id) => !ids.includes(id))] : ids)
          }
          onEdit={beginEdit}
          onHidden={onHidden}
          onKeyDown={(e) => nodeKeys(e, "canvas")}
          onZoom={onZoom}
          onWidth={(width, done) => (done ? setWidth(width) : onView({ width }))}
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
          selection={selection}
          locale={locale}
          drop={drop?.where === "layers" ? { row: drop.row, edge: drop.edge } : undefined}
          onSelect={pick}
          onStep={step}
          onPress={(e, id) => press(e, { id }, false)}
          onKeyDown={(e) => nodeKeys(e, "layers")}
          dragged={() => dragged.current}
        />
        {nodes.length > 0 && (
          <Inspector
            key={selection.join(" ")}
            doc={doc}
            nodes={nodes}
            locale={locale}
            hidden={hidden}
            commit={(commands, verb) => commit(commands, { select: selected, verb })}
            onStep={(direction) => step(direction, true)}
            onRemove={remove}
          />
        )}
      </aside>
    </div>
  );
}
