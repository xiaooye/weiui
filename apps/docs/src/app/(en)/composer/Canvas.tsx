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
import { extendedAdapters, extendedComponents } from "@weiui/genui/react/extended";
import { standardComponents } from "@weiui/genui/react/standard";
import { Button, Textarea } from "@weiui/react";
import {
  type CSSProperties,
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
import { PREVIEW_ATTRIBUTE } from "../themes/lib/theme-state";
import {
  clampZoom,
  dropLine,
  emptyTargets,
  hitAt,
  inMarquee,
  measureBoxes,
  nodeOf,
  revealed,
  stretchRoot,
  textOf,
  undrawn,
  type View,
  WIDTH,
  within,
} from "./model";
import type { Modifiers } from "./Workbench";

interface Layout {
  key: string;
  /** Boxes relative to the surface, in screen pixels, so they move with it when the board scrolls. */
  boxes: Map<string, Box>;
  rtl: boolean;
  signature: string;
}

interface Props {
  doc: DesignDocument;
  selection: readonly string[];
  locale: Language;
  view: View;
  /** Whether the design's theme applies: its stylesheet is scoped to `PREVIEW_ATTRIBUTE`. */
  themed?: boolean;
  marked: readonly string[];
  surface: RefObject<HTMLDivElement | null>;
  board: RefObject<HTMLDivElement | null>;
  drop?: Destination;
  editing?: string;
  onEditDone(value: string | undefined): void;
  onPress(e: PointerEvent, id: string, handle?: boolean): void;
  onPick(id: string, modifiers: Modifiers): void;
  /** Nodes a marquee took in, added to the selection or instead of it. */
  onMarquee(ids: readonly string[], add: boolean): void;
  onEdit(id: string): void;
  onHidden(hidden: boolean): void;
  onKeyDown(e: KeyboardEvent): void;
  onZoom(zoom: number): void;
  onWidth(width: number, done: boolean): void;
}

// Measured geometry is physical: the overlay is placed with the same physical offsets.
const style = (box: Box) => ({
  left: box.left,
  top: box.top,
  width: Math.max(0, box.right - box.left),
  height: Math.max(0, box.bottom - box.top),
});

/** A second press on the same node within this many milliseconds edits its text. */
const DOUBLE = 400;

let light: Record<string, string> | undefined;
/** The light theme's colour tokens, for a light design on a dark page: the page's `:root` values
 * of every token its `.dark` rule changes. */
function lightTokens(): Record<string, string> {
  if (light) return light;
  const root = new Map<string, string>();
  const dark = new Set<string>();
  const visit = (list: CSSRuleList) => {
    for (const rule of list) {
      if (rule instanceof CSSStyleRule) {
        const target =
          rule.selectorText === ":root" ? "root" : rule.selectorText === ".dark" ? "dark" : "";
        if (target)
          for (const name of rule.style) {
            if (!name.startsWith("--")) continue;
            if (target === "root") root.set(name, rule.style.getPropertyValue(name));
            else dark.add(name);
          }
      }
      if ("cssRules" in rule && rule.cssRules instanceof CSSRuleList) visit(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules);
    } catch {
      // A sheet from another origin cannot be read; the page's own tokens are not in one.
    }
  }
  light = Object.fromEntries(
    [...dark].filter((name) => root.has(name)).map((name) => [name, root.get(name) as string]),
  );
  return light;
}

/**
 * The design, drawn by GenUI's own React renderer and inert, at a width and zoom of its own; one
 * overlay above it hit-tests the pointer against the measured boxes (in screen space, so they are
 * exact at every zoom) and draws selection, hover, changes, guides and the drop indicator.
 */
export function Canvas({
  doc,
  selection,
  locale,
  view,
  themed,
  marked,
  surface,
  board,
  drop,
  editing,
  onEditDone,
  onPress,
  onPick,
  onMarquee,
  onEdit,
  onHidden,
  onKeyDown,
  onZoom,
  onWidth,
}: Props) {
  const t = messagesOf(locale).composer;
  const selected = selection[0] ?? doc.root;
  const design = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState<string>();
  const active =
    reveal && nodeOf(doc, reveal) && within(doc, selected, reveal) ? reveal : undefined;
  const shown = useMemo(() => (active ? revealed(doc, active) : doc), [doc, active]);
  const key = useMemo(() => revisionOf(shown), [shown]);
  const [layout, setLayout] = useState<Layout>();
  const [hover, setHover] = useState<string>();
  const [area, setArea] = useState<Box>();
  const [available, setAvailable] = useState(0);
  const [height, setHeight] = useState(0);
  const [darkPage, setDarkPage] = useState(false);
  const zoom = view.zoom;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const width =
    view.width === "fit" ? Math.max(WIDTH.min, Math.floor(available / zoom)) : view.width;

  const measure = useCallback(() => {
    const element = surface.current;
    if (!element || !design.current) return;
    // A component that draws no element gets a stand-in, a target like an empty one.
    for (const { id, into, before } of undrawn(shown, design.current)) {
      const stand = document.createElement("div");
      stand.dataset.genuiNode = id;
      stand.dataset.wcEmpty = "";
      stand.dataset.wcStandIn = "";
      into.insertBefore(stand, before);
    }
    // A node that holds nothing and draws nothing gets a target of its own (see composer.css).
    for (const empty of emptyTargets(shown, design.current)) {
      // A box-less element gets a box to be a target.
      if (getComputedStyle(empty).display === "contents") empty.style.display = "block";
      empty.setAttribute(
        "data-wc-empty",
        getComputedStyle(empty).display.startsWith("inline") ? "inline" : "",
      );
    }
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
    const rtl = frame.current ? getComputedStyle(frame.current).direction === "rtl" : false;
    const signature = `${key}|${rtl}|${[...boxes]
      .map(([id, b]) => `${id}:${b.left},${b.top},${b.right},${b.bottom}`)
      .join(";")}`;
    setLayout((last) => (last?.signature === signature ? last : { key, boxes, rtl, signature }));
    // The surface reaches what the design draws below its frame too (an open menu near its end).
    const reach = Math.max(0, ...[...boxes.values()].map((box) => box.bottom)) / zoomRef.current;
    if (frame.current) setHeight(Math.max(frame.current.offsetHeight, Math.ceil(reach)));
  }, [key, shown, surface]);

  useLayoutEffect(() => {
    measure();
    const next = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(next);
  }, [measure]);
  useEffect(() => {
    let next = 0;
    const schedule = () => {
      cancelAnimationFrame(next);
      next = requestAnimationFrame(measure);
    };
    const measureWidth = () => {
      const element = board.current;
      if (!element) return;
      const css = getComputedStyle(element);
      setAvailable(
        element.clientWidth -
          Number.parseFloat(css.paddingInlineStart) -
          Number.parseFloat(css.paddingInlineEnd) -
          48,
      );
    };
    measureWidth();
    // Where there is no ResizeObserver (a test's DOM), a window resize still measures again.
    const resize =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(() => {
            measureWidth();
            schedule();
          });
    if (surface.current) resize?.observe(surface.current);
    if (design.current) resize?.observe(design.current);
    if (board.current) resize?.observe(board.current);
    const mutation = new MutationObserver(schedule);
    if (design.current)
      mutation.observe(design.current, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    const onResize = () => {
      measureWidth();
      schedule();
    };
    window.addEventListener("resize", onResize);
    const scroller = design.current;
    scroller?.addEventListener("scroll", schedule, true);
    // An overlay that opens or closes moves as it animates: measured again where it ends.
    scroller?.addEventListener("animationend", schedule, true);
    scroller?.addEventListener("transitionend", schedule, true);
    return () => {
      cancelAnimationFrame(next);
      resize?.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", onResize);
      scroller?.removeEventListener("scroll", schedule, true);
      scroller?.removeEventListener("animationend", schedule, true);
      scroller?.removeEventListener("transitionend", schedule, true);
    };
  }, [measure, surface, board]);

  // The page's own theme, to know whether a light design needs the light tokens back.
  useEffect(() => {
    const read = () => setDarkPage(document.documentElement.classList.contains("dark"));
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributeFilter: ["class", "data-theme"] });
    return () => observer.disconnect();
  }, []);

  // Core places an anchored overlay that is not in the top layer by measuring, in viewport
  // pixels; in the frame, a `fixed` element is placed against the frame, scaled: each place it
  // writes is turned into the frame's own pixels.
  useEffect(() => {
    const element = design.current;
    const box = frame.current;
    if (!element || !box) return;
    const settle = (target: HTMLElement) => {
      const left = Number.parseFloat(target.style.left);
      const top = Number.parseFloat(target.style.top);
      if (Number.isNaN(left) || Number.isNaN(top)) return;
      if (target.dataset.wcPlaced === `${target.style.left} ${target.style.top}`) return;
      const origin = box.getBoundingClientRect();
      const scale = zoomRef.current || 1;
      target.style.left = `${(left - origin.left) / scale - box.clientLeft}px`;
      target.style.top = `${(top - origin.top) / scale - box.clientTop}px`;
      target.dataset.wcPlaced = `${target.style.left} ${target.style.top}`;
    };
    const all = () => {
      for (const target of element.querySelectorAll<HTMLElement>('[data-wui-position="measured"]'))
        settle(target);
    };
    all();
    const observer = new MutationObserver(all);
    observer.observe(element, { subtree: true, attributeFilter: ["style", "data-wui-position"] });
    return () => observer.disconnect();
  }, []);

  const current = layout?.key === key ? layout : undefined;
  // A node with no box: show it by starting its owners where it is, or say it is not visible.
  useEffect(() => {
    if (!current) return;
    // A stand-in is a target, not the node: selecting it draws the node itself.
    const standIn = design.current?.querySelector(
      `[data-wc-stand-in][data-genui-node="${CSS.escape(selected)}"]`,
    );
    const visible = current.boxes.has(selected) && !standIn;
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

  // Zooming keeps the point under the pointer where it is.
  const anchor = useRef<{ x: number; y: number; dx: number; dy: number }>(undefined);
  const zoomAt = useCallback(
    (next: number, point?: { x: number; y: number }) => {
      const value = clampZoom(next);
      const element = surface.current;
      if (point && element) {
        const rect = element.getBoundingClientRect();
        anchor.current = {
          x: point.x,
          y: point.y,
          dx: (point.x - rect.left) / zoomRef.current,
          dy: (point.y - rect.top) / zoomRef.current,
        };
      }
      if (value !== zoomRef.current) onZoom(value);
    },
    [onZoom, surface],
  );
  useLayoutEffect(() => {
    const held = anchor.current;
    const element = surface.current;
    const scroller = board.current;
    anchor.current = undefined;
    if (!held || !element || !scroller) return;
    const rect = element.getBoundingClientRect();
    scroller.scrollLeft += rect.left + held.dx * zoom - held.x;
    scroller.scrollTop += rect.top + held.dy * zoom - held.y;
  }, [zoom, surface, board]);

  // Ctrl/⌘ + wheel (and a touchpad's pinch, which arrives as one) zooms; two fingers on a touch
  // screen pinch. The wheel alone, and one finger, scroll the board as usual.
  useEffect(() => {
    const element = board.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomAt(zoomRef.current * Math.exp(-event.deltaY * 0.0025), {
        x: event.clientX,
        y: event.clientY,
      });
    };
    let pinch: { distance: number; zoom: number } | undefined;
    const spread = (list: TouchList) => {
      const [a, b] = [list[0], list[1]];
      return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
    };
    const touchStart = (event: TouchEvent) => {
      pinch =
        event.touches.length === 2
          ? { distance: spread(event.touches), zoom: zoomRef.current }
          : undefined;
    };
    const touchMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2 || !pinch.distance) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      if (!a || !b) return;
      zoomAt(pinch.zoom * (spread(event.touches) / pinch.distance), {
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      });
    };
    const touchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) pinch = undefined;
    };
    element.addEventListener("wheel", wheel, { passive: false });
    element.addEventListener("touchstart", touchStart, { passive: true });
    element.addEventListener("touchmove", touchMove, { passive: false });
    element.addEventListener("touchend", touchEnd);
    element.addEventListener("touchcancel", touchEnd);
    return () => {
      element.removeEventListener("wheel", wheel);
      element.removeEventListener("touchstart", touchStart);
      element.removeEventListener("touchmove", touchMove);
      element.removeEventListener("touchend", touchEnd);
      element.removeEventListener("touchcancel", touchEnd);
    };
  }, [board, zoomAt]);

  // Space held down over the board turns a drag into a pan.
  const space = useRef(false);
  const [panning, setPanning] = useState(false);
  useEffect(() => {
    const down = (event: globalThis.KeyboardEvent) => {
      if (event.key !== " " || event.repeat) return;
      const target = event.target;
      if (!(target instanceof Element) || !board.current?.contains(target)) return;
      if (target.closest("button, input, textarea, select, a")) return;
      event.preventDefault();
      space.current = true;
      setPanning(true);
    };
    const up = (event: globalThis.KeyboardEvent) => {
      if (event.key !== " ") return;
      space.current = false;
      setPanning(false);
    };
    const blur = () => {
      space.current = false;
      setPanning(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [board]);

  function pan(e: PointerEvent) {
    const scroller = board.current;
    if (!scroller) return;
    e.preventDefault();
    const start = {
      x: e.clientX,
      y: e.clientY,
      left: scroller.scrollLeft,
      top: scroller.scrollTop,
    };
    const move = (event: globalThis.PointerEvent) => {
      scroller.scrollLeft = start.left - (event.clientX - start.x);
      scroller.scrollTop = start.top - (event.clientY - start.y);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  /** A mouse press on the empty canvas draws a marquee; the nodes wholly inside are selected. */
  function marquee(e: PointerEvent) {
    const element = surface.current;
    if (!element || !design.current) return;
    e.preventDefault();
    (e.target as HTMLElement | null)?.closest<HTMLElement>("[tabindex]")?.focus();
    const origin = element.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    const modifiers = { extend: e.shiftKey, toggle: e.ctrlKey || e.metaKey };
    let moved = false;
    const boxOf = (x: number, y: number): Box => ({
      left: Math.min(start.x, x),
      top: Math.min(start.y, y),
      right: Math.max(start.x, x),
      bottom: Math.max(start.y, y),
    });
    const move = (event: globalThis.PointerEvent) => {
      moved ||= Math.abs(event.clientX - start.x) + Math.abs(event.clientY - start.y) > 4;
      if (!moved) return;
      const box = boxOf(event.clientX, event.clientY);
      setArea({
        left: box.left - origin.left,
        top: box.top - origin.top,
        right: box.right - origin.left,
        bottom: box.bottom - origin.top,
      });
    };
    const up = (event: globalThis.PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setArea(undefined);
      if (!moved || event.type === "pointercancel" || !design.current) {
        if (event.type === "pointerup") onPick(doc.root, modifiers);
        return;
      }
      const ids = inMarquee(doc, measureBoxes(design.current), boxOf(event.clientX, event.clientY));
      if (!ids.length) {
        onPick(doc.root, {});
        return;
      }
      onMarquee(ids, !!(modifiers.extend || modifiers.toggle));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  const hit = (e: { clientX: number; clientY: number }) => {
    const element = surface.current;
    if (!element || !design.current) return undefined;
    const stage = element.getBoundingClientRect();
    const boxes = stretchRoot(measureBoxes(design.current), doc.root, stage);
    return hitAt(doc, boxes, { x: e.clientX, y: e.clientY });
  };
  const last = useRef<{ id: string; time: number; x: number; y: number }>(undefined);

  /** The design's width: dragged at the stage's inline end, or with arrow keys on the handle. */
  function resize(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const sign = board.current && getComputedStyle(board.current).direction === "rtl" ? -1 : 1;
    const start = { x: e.clientX, width };
    let value = width;
    const move = (event: globalThis.PointerEvent) => {
      value = Math.round(
        Math.min(
          WIDTH.max,
          Math.max(WIDTH.min, start.width + (sign * (event.clientX - start.x)) / zoom),
        ),
      );
      onWidth(value, false);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      onWidth(value, true);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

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
  const hoverBox = hover && !selection.includes(hover) ? boxes?.get(hover) : undefined;
  const target = drop && boxes ? dropLine(doc, boxes, drop, current?.rtl ?? false) : undefined;
  const dropParent = drop && nodeOf(doc, drop.parent);
  const editBox = editing ? boxes?.get(editing) : undefined;
  const size = (box: Box) =>
    format(t.sizeIs, {
      width: Math.round((box.right - box.left) / zoom),
      height: Math.round((box.bottom - box.top) / zoom),
    });
  const frameStyle: CSSProperties = {
    inlineSize: width,
    transform: `scale(${zoom})`,
    colorScheme: view.theme,
    ...(view.theme === "light" && darkPage ? lightTokens() : {}),
  };
  return (
    <div ref={board} className="wc-board" data-panning={panning ? "" : undefined}>
      <div className="wc-canvas-row">
        <div
          id="wc-canvas"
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
          <div
            ref={surface}
            className="wc-surface"
            style={{ inlineSize: width * zoom, blockSize: Math.max(height, 1) * zoom }}
          >
            <div
              ref={frame}
              className={view.theme === "dark" ? "wc-frame dark" : "wc-frame"}
              data-theme={view.theme}
              {...(themed ? { [PREVIEW_ATTRIBUTE]: "" } : {})}
              data-wui-density={view.density === "compact" ? "compact" : undefined}
              dir={view.dir}
              style={frameStyle}
            >
              <div ref={design} className="wc-design" inert>
                <GenUI
                  key={key}
                  catalog={rules}
                  components={{ ...standardComponents, ...extendedComponents }}
                  adapters={extendedAdapters}
                  // A design document is GenUI's own format; only its arrays are typed read-only.
                  document={shown as GenDocumentInput}
                  politeness="off"
                  locale={locale}
                  // Overlays, portals and toasts stay in the frame, out of the page's top layer.
                  contained
                />
              </div>
            </div>
            <div
              className="wc-overlay"
              aria-hidden="true"
              onPointerDown={(e) => {
                if (editing) return;
                if (e.button === 1 || (space.current && e.button === 0)) {
                  pan(e);
                  return;
                }
                if (e.button !== 0) return;
                const id = hit(e);
                if (!id) return;
                // A second press on the node edits its text: no browser's `dblclick` or `detail`
                // is needed for it, so it works the same everywhere.
                const before = last.current;
                const plain = !e.shiftKey && !e.ctrlKey && !e.metaKey;
                if (
                  plain &&
                  before?.id === id &&
                  e.timeStamp - before.time < DOUBLE &&
                  Math.hypot(e.clientX - before.x, e.clientY - before.y) < 12
                ) {
                  last.current = undefined;
                  e.preventDefault();
                  onEdit(id);
                  return;
                }
                last.current = { id, time: e.timeStamp, x: e.clientX, y: e.clientY };
                if (id === doc.root && e.pointerType === "mouse") marquee(e);
                else onPress(e, id);
              }}
              onPointerMove={(e) => {
                if (e.buttons) return;
                const id = hit(e);
                setHover((was) => (was === id ? was : id));
              }}
              onPointerLeave={() => setHover(undefined)}
            >
              {marked.map((id) => {
                const box = boxes?.get(id);
                return (
                  box && (
                    <div key={id} className="wc-changed" data-changed={id} style={style(box)}>
                      <span className="wc-mark">±</span>
                    </div>
                  )
                );
              })}
              {hoverBox && <div className="wc-hover" style={style(hoverBox)} />}
              {selection.slice(1).map((id) => {
                const box = boxes?.get(id);
                return (
                  box && <div key={id} className="wc-selection" data-extra="" style={style(box)} />
                );
              })}
              {selectedBox && (
                <div className="wc-selection" data-selected={selected} style={style(selectedBox)}>
                  <span className="wc-tag">
                    {nodeOf(doc, selected)?.component}
                    <span className="wc-size"> · {size(selectedBox)}</span>
                  </span>
                  {selected !== doc.root && (
                    <span
                      className="wc-handle"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onPress(e, selected, true);
                      }}
                    >
                      ✥
                    </span>
                  )}
                </div>
              )}
              {area && <div className="wc-marquee" style={style(area)} />}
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
              {target?.line && target.gaps && (
                <div
                  className="wc-gap"
                  style={{ left: target.line.right + 4, top: target.line.bottom + 2 }}
                >
                  {format(t.gaps, {
                    before: Math.round(target.gaps.previous / zoom),
                    after: Math.round(target.gaps.next / zoom),
                  })}
                </div>
              )}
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
        <Button
          variant="ghost"
          className="wc-resize"
          aria-label={`${t.resize}: ${format(t.widthIs, { value: width })}`}
          onPointerDown={resize}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 50 : 10;
            const change: Record<string, number> = {
              ArrowRight: step,
              ArrowUp: step,
              ArrowLeft: -step,
              ArrowDown: -step,
              Home: WIDTH.min - width,
              End: WIDTH.max - width,
            };
            const by = change[e.key];
            if (by === undefined) return;
            e.preventDefault();
            onWidth(Math.min(WIDTH.max, Math.max(WIDTH.min, width + by)), true);
          }}
        >
          <span aria-hidden="true">⋮</span>
        </Button>
      </div>
    </div>
  );
}
