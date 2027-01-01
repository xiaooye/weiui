"use client";

import {
  type Box,
  type Change,
  type Command,
  type Component,
  type Destination,
  type Editor,
  explain,
  type Issue,
  isDrag,
  type Language,
  type LayerStep,
  type Layout,
  type Point,
  stepLayer,
} from "@weiui/composer-engine";
import { ROOM_SIZES, type RoomSize } from "@weiui/core";
import { Button, Input } from "@weiui/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { composerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import { Canvas } from "./Canvas";
import { countsOf, type Diagnosed } from "./diagnostics-model";
import { Inspector } from "./Inspector";
import { Layers } from "./Layers";
import { LayoutBar } from "./LayoutBar";
import {
  clampZoom,
  type DropSource,
  type DropTarget,
  dropCommands,
  type Edge,
  editsText,
  enterNext,
  extended,
  type Flow,
  firstAdded,
  intoEnd,
  layerDrop,
  measureBoxes,
  measureFlows,
  motionOf,
  nodeOf,
  placeDrop,
  stepAll,
  stretchRoot,
  toggled,
  type View,
  WIDTH,
  whyNot,
  zoomStep,
} from "./model";
import { Palette } from "./Palette";
import { BASE_WIDTH, SizeSwitch } from "./RoomFields";
import { SampleData } from "./SampleData";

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
  /** The design's accessibility diagnostics, when they are of the document shown. */
  diagnosed?: Diagnosed;
  /** After each drawing of the design (see `Canvas`'s `onDrawn`). */
  onDrawn?(design: Element, shown: Editor["doc"], locale: Language): void;
  /** The playground: one component, so no palette and no layer tree; the canvas and the inspector. */
  solo?: boolean;
  onView(next: Partial<View>, note?: string): void;
  onZoom(zoom: number): void;
  commit(commands: readonly Command[], options?: CommitOptions): Issue | undefined;
  choose(ids: readonly string[], verb?: string): void;
  select(id: string): void;
  add(component: Component, at?: Destination): void;
  remove(): void;
  wrap(layout: Layout): void;
  unwrap(): void;
  notify(text: string): void;
}

type Source = { component: Component } | { id: string };
type Drop =
  | { where: "canvas"; target: DropTarget }
  | { where: "layers"; at: Destination; row: string; edge: Edge };
/** Where a drag goes, and the reason of the container under the pointer that does not take it. */
interface Located {
  drop?: Drop;
  refused?: { id: string; issue: Issue };
}

/** Alt + these keys (by their place on the keyboard, as Alt changes the character) wrap or unwrap. */
const wrapKeys: Readonly<Record<string, Layout | "unwrap">> = {
  KeyR: "row",
  KeyC: "column",
  KeyG: "grid",
  KeyU: "unwrap",
};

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
  diagnosed,
  onDrawn,
  solo = false,
  onView,
  onZoom,
  commit,
  choose,
  select,
  add,
  remove,
  wrap,
  unwrap,
  notify,
}: Props) {
  const t = composerMessages(locale);
  const { doc, selected } = editor;
  const issues = useMemo(
    () => (diagnosed ? countsOf(diagnosed.diagnostics) : undefined),
    [diagnosed],
  );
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

  const sourceOf = (source: Source): DropSource =>
    "id" in source ? { moving: source.id } : { adding: source.component };

  /** Where a drop at `point` goes: a container of the canvas (its children's flows read once per
   * gesture) or a row of the layer tree. */
  function locate(point: Point, source: Source, flows: () => Map<string, Flow>): Located {
    const element = document.elementFromPoint(point.x, point.y);
    const stage = surface.current;
    const from = sourceOf(source);
    if (stage && element && stage.contains(element)) {
      const boxes = stretchRoot(measureBoxes(stage), doc.root, stage.getBoundingClientRect());
      const frame = stage.querySelector(".wc-frame") ?? stage;
      const rtl = getComputedStyle(frame).direction === "rtl";
      const found = placeDrop(doc, boxes, flows(), point, from, rtl);
      // The canvas draws in its surface's pixels.
      const origin = stage.getBoundingClientRect();
      const local = (box: Box): Box => ({
        left: box.left - origin.left,
        top: box.top - origin.top,
        right: box.right - origin.left,
        bottom: box.bottom - origin.top,
      });
      const placement = found.target?.placement;
      const drawn: DropTarget["placement"] | undefined =
        placement?.kind === "beside"
          ? { ...placement, half: local(placement.half) }
          : placement?.line
            ? { ...placement, line: local(placement.line) }
            : placement;
      return {
        ...(found.target && drawn
          ? { drop: { where: "canvas", target: { ...found.target, placement: drawn } } }
          : {}),
        ...(found.refused ? { refused: found.refused } : {}),
      };
    }
    const row = element?.closest<HTMLElement>("[data-layer]");
    const id = row?.dataset.layer;
    if (row && id) {
      const rect = row.getBoundingClientRect();
      const found = layerDrop(
        doc,
        id,
        (point.y - rect.top) / rect.height,
        from.moving,
        from.adding,
      );
      if (found) return { drop: { where: "layers", ...found, row: id } };
      const issue = whyNot(doc, id, from);
      return issue ? { refused: { id, issue } } : {};
    }
    return {};
  }

  /** A click on a node: select it, or with Shift or Ctrl/⌘ grow or shrink the selection. */
  function pick(id: string, modifiers: Modifiers = {}) {
    if (modifiers.toggle) {
      const next = toggled(selection, id);
      choose(next.length ? next : [id]);
    } else if (modifiers.extend) choose(extended(doc, selection, id));
    else select(id);
  }

  /** What the status line says of a container that does not take the dragged thing. */
  const refusalText = (refused: Located["refused"]) => {
    if (!refused) return t.noDrop;
    const { message, hint } = explain(refused.issue, locale);
    return format(t.refusedHere, {
      component: nodeOf(doc, refused.id)?.component ?? "",
      reason: `${message} ${hint}`.trim(),
    });
  };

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
    let said = "";
    let flows: Map<string, Flow> | undefined;
    const flowsOf = () => {
      flows ??= surface.current ? measureFlows(surface.current) : new Map();
      return flows;
    };
    const label =
      "id" in source ? (nodeOf(doc, source.id)?.component ?? source.id) : source.component;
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
      setCarried(undefined);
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
      if (!dragged.current)
        setCarried({ label, ids: "id" in source ? group(source.id) : [], ...point });
      dragged.current = true;
      ghostAt(point);
      const found = locate(point, source, flowsOf);
      last = found.drop;
      setDrop(last);
      // The deepest container under the pointer says why it does not take it, also when one
      // around it does.
      const text = found.refused ? refusalText(found.refused) : "";
      if (text && text !== said) notify(text);
      said = text;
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
      const point = { x: event.clientX, y: event.clientY };
      const found = locate(point, source, flowsOf);
      const target = found.drop ?? last;
      if (!target) {
        notify(refusalText(found.refused));
        return;
      }
      const placement =
        target.where === "canvas"
          ? target.target.placement
          : ({ kind: "insert", at: target.at } as const);
      const from = sourceOf(source);
      const list = dropCommands(doc, placement, from, selection, locale);
      const chosen =
        "id" in source ? source.id : firstAdded(list.filter((command) => command.type !== "wrap"));
      const issue = commit(list, {
        verb: "id" in source ? t.moved : t.added,
        ...(chosen ? { select: chosen } : {}),
        pick: () => [],
      });
      if (!issue && chosen) settle(point, label, chosen);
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

  /** The selection a drag of `id` carries: the whole selection when `id` is in it. */
  const group = (id: string) =>
    selection.length > 1 && selection.includes(id) ? [...selection] : [id];

  // What a drag carries: its name in a ghost that follows the pointer, and the nodes it lifts.
  const [carried, setCarried] = useState<{ label: string; ids: string[]; x: number; y: number }>();
  const [landing, setLanding] = useState<{ label: string; id: string; x: number; y: number }>();
  const ghost = useRef<HTMLDivElement>(null);
  const ghostAt = (point: Point) => {
    // Written straight to the ghost's transform: a pointer move re-renders nothing for it.
    if (ghost.current) ghost.current.style.transform = `translate(${point.x}px, ${point.y}px)`;
  };
  /** After a drop, the ghost settles into where the node now is, then goes. */
  function settle(point: Point, label: string, id: string) {
    if (!motionOf(document.documentElement)) return;
    setLanding({ label, id, x: point.x, y: point.y });
  }
  useEffect(() => {
    if (!landing) return;
    const motion = motionOf(document.documentElement);
    let animation: Animation | undefined;
    // Two frames: the design is drawn again for the new revision, then measured.
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const element = surface.current?.querySelector(
          `.wc-design [data-genui-node="${CSS.escape(landing.id)}"]`,
        );
        const box = element?.getBoundingClientRect();
        const node = ghost.current;
        if (!motion || !box || !node) {
          setLanding(undefined);
          return;
        }
        animation = node.animate(
          [
            { transform: `translate(${landing.x}px, ${landing.y}px)`, opacity: 1 },
            { transform: `translate(${box.left}px, ${box.top}px)`, opacity: 0 },
          ],
          { duration: motion.duration, easing: motion.easing },
        );
        animation.onfinish = () => setLanding(undefined);
      }),
    );
    return () => {
      cancelAnimationFrame(frame);
      animation?.cancel();
    };
  }, [landing]);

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
    const wrapping = e.altKey && !e.shiftKey ? wrapKeys[e.code] : undefined;
    if (wrapping) {
      e.preventDefault();
      if (wrapping === "unwrap") unwrap();
      else wrap(wrapping);
      return;
    }
    if (e.altKey && e.shiftKey && e.key === "ArrowRight") {
      e.preventDefault();
      const list = enterNext(doc, selection);
      if (list) commit(list, { verb: t.moved, select: selected });
      else notify(t.noNext);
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
  /** The size edits count from: the canvas is a room of that size. A width of another kind ends it. */
  const [chosenSize, setChosenSize] = useState<RoomSize>();
  const size = chosenSize && view.width === ROOM_SIZES[chosenSize] ? chosenSize : undefined;
  const changeSize = (next: RoomSize | undefined) => {
    setChosenSize(next);
    const width = next ? ROOM_SIZES[next] : BASE_WIDTH;
    onView({ width }, next ? format(t.rooms.sizeFrom, { size: next, width }) : t.rooms.baseLong);
  };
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
      <SizeSwitch
        size={size}
        node={nodes.length === 1 ? nodes[0] : undefined}
        t={t}
        onSize={changeSize}
      />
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
      data-solo={solo ? "" : undefined}
      data-dragging={drop ? "" : undefined}
      data-lifted={lift ? "" : undefined}
    >
      {!solo && (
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
      )}
      <div className="wc-board-area">
        {bar}
        {!solo && (
          <SampleData
            doc={doc}
            t={t}
            commit={(commands, verb) => commit(commands, { select: selected, verb })}
          />
        )}
        {nodes.length > 0 && (
          <LayoutBar
            key={selection.join(" ")}
            doc={doc}
            selection={selection}
            selected={selected}
            locale={locale}
            solo={solo}
            dir={view.dir}
            commit={commit}
            wrap={wrap}
            unwrap={unwrap}
          />
        )}
        <Canvas
          doc={doc}
          commit={commit}
          selection={selection}
          locale={locale}
          view={view}
          themed={themed}
          marked={marked}
          flags={issues}
          onDrawn={onDrawn}
          surface={surface}
          board={board}
          drop={drop?.where === "canvas" ? drop.target : undefined}
          lifted={carried?.ids}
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
      <aside className="wc-panel wc-end" aria-label={solo ? t.properties : t.structure}>
        {!solo && (
          <Layers
            doc={doc}
            selection={selection}
            locale={locale}
            issues={issues}
            drop={
              drop?.where === "layers" ? { row: drop.row, edge: drop.edge, at: drop.at } : undefined
            }
            onSelect={pick}
            onStep={step}
            onPress={(e, id) => press(e, { id }, false)}
            onKeyDown={(e) => nodeKeys(e, "layers")}
            dragged={() => dragged.current}
          />
        )}
        {nodes.length > 0 && (
          <Inspector
            key={selection.join(" ")}
            doc={doc}
            nodes={nodes}
            locale={locale}
            dir={view.dir}
            hidden={hidden}
            {...(size ? { size } : {})}
            diagnostics={
              nodes.length === 1
                ? diagnosed?.diagnostics.filter((each) => each.nodeId === selected)
                : undefined
            }
            commit={(commands, verb) => commit(commands, { select: selected, verb })}
            onStep={(direction) => step(direction, true)}
            onRemove={remove}
          />
        )}
      </aside>
      {(carried || landing) && (
        <div
          ref={ghost}
          className="wc-ghost"
          aria-hidden="true"
          data-landing={landing ? "" : undefined}
          // Pointer coordinates are physical, as the canvas overlay's are.
          style={{
            left: 0,
            top: 0,
            transform: `translate(${(landing ?? carried)?.x ?? 0}px, ${(landing ?? carried)?.y ?? 0}px)`,
          }}
        >
          {landing?.label ?? carried?.label}
        </div>
      )}
    </div>
  );
}
