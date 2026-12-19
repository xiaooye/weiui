"use client";

import {
  type Box,
  type Command,
  type Document as DesignDocument,
  type Issue,
  type Language,
  type LayoutPatch,
  patchLayout,
  revisionOf,
  rules,
} from "@weiui/composer-engine";
import type { GenDocumentInput } from "@weiui/genui";
import { boxlessReason, type LayoutSides } from "@weiui/genui/layout";
import { GenUI } from "@weiui/genui/react";
import { extendedAdapters, extendedComponents } from "@weiui/genui/react/extended";
import { standardComponents } from "@weiui/genui/react/standard";
import { Button, Textarea } from "@weiui/react";
import {
  type ComponentProps,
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
import { Handles, type Measured, measureNode } from "./Handles";
import {
  clampZoom,
  type DropTarget,
  emptyTargets,
  flights,
  hitAt,
  type Integration,
  inMarquee,
  integrationsOf,
  isEmptyContainer,
  measureBoxes,
  motionOf,
  nodeOf,
  revealed,
  revealIn,
  stretchRoot,
  textOf,
  undrawn,
  type View,
  WIDTH,
  within,
} from "./model";
import {
  dragMove,
  dragResize,
  type Handle,
  presetResize,
  type Reading,
  readingOf,
  type Sized,
  stepMove,
  stepResize,
} from "./resize-model";
import type { CommitOptions, Modifiers } from "./Workbench";

type GenComponents = NonNullable<ComponentProps<typeof GenUI>["components"]>;
type GenAdapters = NonNullable<ComponentProps<typeof GenUI>["adapters"]>;
interface Entry {
  components: GenComponents;
  adapters: GenAdapters;
}
/** The ecosystem integrations, each its own chunk: fetched only for a design that holds one. */
const LOADERS: Readonly<Record<Integration, () => Promise<Entry>>> = {
  editor: () =>
    import("@weiui/genui/react/editor").then((m) => ({
      components: m.editorComponents,
      adapters: m.editorAdapters,
    })),
  "data-table": () =>
    import("@weiui/genui/react/data-table").then((m) => ({
      components: m.dataTableComponents,
      adapters: m.dataTableAdapters,
    })),
  chart: () =>
    import("@weiui/genui/react/chart").then((m) => ({
      components: m.chartComponents,
      adapters: m.chartAdapters,
    })),
};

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
  /** How many accessibility problems each node has: marked on it, by a sign and its number. */
  flags?: ReadonlyMap<string, number>;
  /**
   * After each drawing of the design: its element, the document drawn (a selected overlay opened)
   * and its language. A theme that moves no box changes nothing Core checks: it is not a drawing.
   */
  onDrawn?(design: Element, shown: DesignDocument, locale: Language): void;
  surface: RefObject<HTMLDivElement | null>;
  board: RefObject<HTMLDivElement | null>;
  /** The container a drag would drop into, and where; in the surface's pixels. */
  drop?: DropTarget;
  /** The nodes a drag carries: dimmed where they are. */
  lifted?: readonly string[];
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
  /**
   * One batch as one step of the history; the engine's refusal comes back (and is said). Without
   * it the canvas draws no resize handles and places no node itself.
   */
  commit?(commands: readonly Command[], options?: CommitOptions): Issue | undefined;
}

/** A drag on the canvas that resizes or places a node: what it shows beside the pointer. */
interface Gesture {
  text: string;
  hint?: string;
  /** The pointer, in the surface's pixels. */
  x: number;
  y: number;
  /** The lines it is aligned on, in the surface's pixels. */
  guides: Box[];
  snapped: boolean;
}

/** Arrow keys as steps on the screen: x to the right, y down. */
const ARROWS: Readonly<Record<string, { x: number; y: number }>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
/** A pointer within this many screen pixels of a line is caught by it. */
const CATCH = 6;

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
  flags,
  onDrawn,
  surface,
  board,
  drop,
  lifted,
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
  commit,
}: Props) {
  const t = messagesOf(locale).composer;
  const h = t.handles;
  const selected = selection[0] ?? doc.root;
  const design = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState<string>();
  const active =
    reveal && nodeOf(doc, reveal) && within(doc, selected, reveal) ? reveal : undefined;
  const shown = useMemo(() => (active ? revealed(doc, active) : doc), [doc, active]);
  const key = useMemo(() => revisionOf(shown), [shown]);
  const [loaded, setLoaded] = useState<Partial<Record<Integration, Entry>>>({});
  const requested = useRef(new Set<Integration>());
  const needed = useMemo(() => integrationsOf(shown), [shown]);
  useEffect(() => {
    for (const name of needed) {
      if (requested.current.has(name)) continue;
      requested.current.add(name);
      LOADERS[name]().then(
        (entry) => setLoaded((last) => ({ ...last, [name]: entry })),
        // A failed load may be tried again by the next edit.
        () => requested.current.delete(name),
      );
    }
  }, [needed]);
  const ready = needed.filter((name) => loaded[name]).join(",");
  const integrated = useMemo(() => {
    const entries = Object.values(loaded);
    return {
      components: Object.assign({}, ...entries.map((entry) => entry.components)),
      adapters: Object.assign({}, ...entries.map((entry) => entry.adapters)),
    };
  }, [loaded]);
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

  /** The workbench's own animations of the design's elements: none is left behind. */
  const flying = useRef<Animation[]>([]);
  /** The revision drawn now, and where its nodes were drawn just before the next one replaced it. */
  const drawnKey = useRef<string>(undefined);
  const before = useRef<Map<string, Box>>(undefined);
  if (
    design.current &&
    drawnKey.current !== undefined &&
    drawnKey.current !== key &&
    !before.current
  )
    // Read before the new revision is drawn: an element in flight is read where it is now.
    before.current = measureBoxes(design.current);

  const measure = useCallback(() => {
    const element = surface.current;
    if (!element || !design.current) return;
    // Mid-flight boxes are not where nodes are: measured again when the motion ends.
    if (flying.current.some((animation) => animation.playState === "running")) return;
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

  /**
   * Nodes that are still there move from where they were to where they are now, new ones fade
   * in: transforms and opacity of the design's own elements, through the Web Animations API, so
   * nothing is written to the document or left on an element. All reads come before any write.
   */
  const fly = useCallback(
    (old: Map<string, Box>) => {
      for (const animation of flying.current) animation.cancel();
      flying.current = [];
      const root = design.current;
      const motion = root && motionOf(root);
      if (!root || !motion) return;
      const elements = new Map<string, HTMLElement>();
      for (const element of root.querySelectorAll<HTMLElement>("[data-genui-node]")) {
        const id = element.dataset.genuiNode;
        if (id && !elements.has(id) && !("wcStandIn" in element.dataset)) elements.set(id, element);
      }
      const able = new Set(
        [...elements]
          .filter(([, element]) => getComputedStyle(element).display !== "contents")
          .map(([id]) => id),
      );
      const { moves, entering } = flights(shown, old, measureBoxes(root), {
        zoom: zoomRef.current,
        reduced: false,
        animatable: (id) => able.has(id),
      });
      const timing = { duration: motion.duration, easing: motion.easing };
      const started: Animation[] = [];
      for (const { id, dx, dy } of moves) {
        started.push(
          (elements.get(id) as HTMLElement).animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0px, 0px)" }],
            { ...timing, composite: "add" },
          ),
        );
      }
      for (const id of entering) {
        const element = elements.get(id) as HTMLElement;
        started.push(element.animate([{ opacity: 0 }, { opacity: 1 }], timing));
        started.push(
          element.animate([{ transform: "scale(0.96)" }, { transform: "scale(1)" }], {
            ...timing,
            composite: "add",
          }),
        );
      }
      flying.current = started;
      if (started.length)
        Promise.allSettled(started.map((animation) => animation.finished)).then(() => {
          if (flying.current === started) {
            flying.current = [];
            measure();
          }
        });
    },
    [shown, measure],
  );

  useLayoutEffect(() => {
    // A flight the new revision replaced ends here, so it is measured where it lands.
    if (drawnKey.current !== key) for (const animation of flying.current) animation.cancel();
    measure();
    const old = before.current;
    before.current = undefined;
    if (old && drawnKey.current !== key) fly(old);
    drawnKey.current = key;
    const next = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(next);
  }, [measure, fly, key]);
  useEffect(
    () => () => {
      for (const animation of flying.current) animation.cancel();
    },
    [],
  );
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
    // Into the board's own view only: the page stays where the reader scrolled it. The box is the
    // one measured (a node with no box of its own is what it draws), relative to the surface.
    const box = current.boxes.get(selected);
    const origin = surface.current?.getBoundingClientRect();
    if (box && origin && board.current)
      revealIn(board.current, {
        left: origin.left + box.left,
        top: origin.top + box.top,
        right: origin.left + box.right,
        bottom: origin.top + box.bottom,
      });
  }, [current, selected, board, surface]);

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

  // Direct manipulation: resize handles on the selected node, and freely placed nodes dragged.
  const [gesture, setGesture] = useState<Gesture>();
  /** The selection's outline settles once when a size or a place is committed. */
  const [settling, setSettling] = useState(false);
  /** Why End set no `fill`, said in the canvas's status region. */
  const [unfilled, setUnfilled] = useState("");
  const rtlNow = () =>
    frame.current ? getComputedStyle(frame.current).direction === "rtl" : false;
  const measureFor = (id: string): Measured | undefined =>
    design.current
      ? measureNode(doc, id, design.current, zoomRef.current, current?.rtl ?? rtlNow())
      : undefined;
  const reading = (value: Reading) =>
    value.kind === "units"
      ? format(h.units, { units: value.units, px: Math.round(value.px) })
      : value.kind === "percent"
        ? value.value
        : h[value.kind];
  const sizeText = (sized: Sized) =>
    [
      sized.width && format(h.width, { value: reading(sized.width) }),
      sized.height && format(h.height, { value: reading(sized.height) }),
    ]
      .filter(Boolean)
      .join(", ");
  const insetText = (inset: LayoutSides, unit: number) =>
    (["start", "top", "end", "bottom"] as const)
      .flatMap((side) => {
        const value = inset[side];
        return value === undefined
          ? []
          : [format(h.side, { side: h.sides[side], value: reading(readingOf(value, unit)) })];
      })
      .join(", ");
  /** One `layout` command; a refused one leaves the element as the renderer drew it. */
  const commitLayout = (
    id: string,
    patch: LayoutPatch,
    verb: string,
    refusal: string,
    measured?: Measured,
  ) => {
    if (!commit || !Object.keys(patch).length) {
      measured?.preview.restore();
      return;
    }
    const issue = commit([{ type: "layout", id, layout: patch }], { verb, select: id, refusal });
    if (issue) measured?.preview.restore();
    else setSettling(true);
  };

  /**
   * Follows the pointer until it is released (`end(true)`), cancelled or Escape is pressed
   * (`end(false)`); Alt held or let go mid-drag is a move too. Escape goes no farther than here.
   * A move with no button down is a release no `pointerup` reached the page with (let go outside
   * it): it ends where the pointer last was. The pointer's capture lost before its release (its
   * element gone, another taking it) and the window losing focus cancel. Another pointer's events
   * (a second finger) are not this gesture's.
   */
  function track(
    e: PointerEvent,
    move: (point: { x: number; y: number }, alt: boolean) => void,
    end: (keep: boolean) => void,
  ) {
    let point = { x: e.clientX, y: e.clientY };
    let alt = e.altKey;
    const pointerId = e.pointerId;
    const other = (event: Event) =>
      event instanceof MouseEvent &&
      "pointerId" in event &&
      (event as globalThis.PointerEvent).pointerId !== pointerId;
    const onMove = (event: globalThis.PointerEvent) => {
      if (other(event)) return;
      if (event.buttons === 0) {
        stop();
        end(true);
        return;
      }
      point = { x: event.clientX, y: event.clientY };
      alt = event.altKey;
      move(point, alt);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && event.type === "keydown") {
        event.preventDefault();
        event.stopPropagation();
        stop();
        end(false);
      } else if (event.key === "Alt") {
        event.preventDefault();
        alt = event.type === "keydown";
        move(point, alt);
      }
    };
    const onUp = (event: Event) => {
      if (other(event)) return;
      stop();
      end(true);
    };
    const onCancel = (event: Event) => {
      if (other(event)) return;
      stop();
      end(false);
    };
    function stop() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("lostpointercapture", onCancel);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      window.removeEventListener("blur", onCancel);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("lostpointercapture", onCancel);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    window.addEventListener("blur", onCancel);
  }

  /** The pointer in the surface's pixels. */
  const local = (point: { x: number; y: number }) => {
    const origin = surface.current?.getBoundingClientRect();
    return { x: point.x - (origin?.left ?? 0), y: point.y - (origin?.top ?? 0) };
  };

  /** A handle dragged: the node is drawn at the new size as it goes, committed once at the end. */
  function resizeFrom(e: PointerEvent, handle: Handle) {
    if (e.button !== 0 || !commit) return;
    e.preventDefault();
    e.stopPropagation();
    const id = selected;
    const measured = measureFor(id);
    if (!measured) return;
    const scale = zoomRef.current || 1;
    const start = { x: e.clientX, y: e.clientY };
    let result: Sized | undefined;
    setSettling(false);
    track(
      e,
      (point, alt) => {
        if (!result && Math.hypot(point.x - start.x, point.y - start.y) < 2) return;
        result = dragResize(
          measured.geometry,
          handle,
          (point.x - start.x) / scale,
          (point.y - start.y) / scale,
          alt,
        );
        measured.preview.show(patchLayout(measured.geometry.layout, result.patch));
        setGesture({
          text: sizeText(result),
          ...(alt ? {} : { hint: h.percentHint }),
          ...local(point),
          guides: [],
          snapped: result.snapped,
        });
      },
      (keep) => {
        setGesture(undefined);
        if (!keep || !result) {
          measured.preview.restore();
          return;
        }
        commitLayout(
          id,
          result.patch,
          format(h.resized, { value: sizeText(result) }),
          h.refused,
          measured,
        );
      },
    );
  }

  /** A freely placed node dragged: placed by its insets, caught by its parent's and siblings' lines. */
  function placeFrom(e: PointerEvent, id: string) {
    e.preventDefault();
    (e.target as HTMLElement | null)?.closest<HTMLElement>("[tabindex]")?.focus();
    if (selection.length !== 1 || selected !== id) onPick(id, {});
    const measured = measureFor(id);
    if (!measured) return;
    const scale = zoomRef.current || 1;
    const start = { x: e.clientX, y: e.clientY };
    const origin = surface.current?.getBoundingClientRect();
    const ox = origin?.left ?? 0;
    const oy = origin?.top ?? 0;
    let result: ReturnType<typeof dragMove> | undefined;
    setSettling(false);
    track(
      e,
      (point) => {
        if (!result && Math.hypot(point.x - start.x, point.y - start.y) < 4) return;
        result = dragMove(
          { geometry: measured.geometry, siblings: measured.siblings },
          (point.x - start.x) / scale,
          (point.y - start.y) / scale,
          CATCH / scale,
        );
        measured.preview.show(patchLayout(measured.geometry.layout, result.patch));
        setGesture({
          text: insetText(result.inset, measured.geometry.unit),
          ...local(point),
          guides: result.guides.map((guide) =>
            guide.axis === "x"
              ? {
                  left: guide.at * scale - ox,
                  right: guide.at * scale - ox,
                  top: guide.from * scale - oy,
                  bottom: guide.to * scale - oy,
                }
              : {
                  left: guide.from * scale - ox,
                  right: guide.to * scale - ox,
                  top: guide.at * scale - oy,
                  bottom: guide.at * scale - oy,
                },
          ),
          snapped: result.guides.length > 0,
        });
      },
      (keep) => {
        setGesture(undefined);
        if (!keep || !result) {
          measured.preview.restore();
          return;
        }
        commitLayout(
          id,
          result.patch,
          format(h.placed, { value: insetText(result.inset, measured.geometry.unit) }),
          h.notPlaced,
          measured,
        );
      },
    );
  }

  /** Arrow keys on a handle: a step out or in (Shift: four); Home hugs, End fills. */
  function resizeKeys(e: KeyboardEvent<HTMLButtonElement>, handle: Handle) {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const arrow = ARROWS[e.key];
    if (!arrow && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    e.stopPropagation();
    const measured = measureFor(selected);
    if (!measured) return;
    const steps = e.shiftKey ? 4 : 1;
    const result = arrow
      ? stepResize(measured.geometry, handle, { x: arrow.x * steps, y: arrow.y * steps })
      : presetResize(measured.geometry, handle, e.key === "Home" ? "hug" : "fill");
    // `fill` where the parent gives no set room means nothing: said, not set.
    setUnfilled(
      result.unfilled?.length
        ? format(h.noFill, { axis: result.unfilled.map((axis) => h.axes[axis]).join(h.and) })
        : "",
    );
    commitLayout(selected, result.patch, format(h.resized, { value: sizeText(result) }), h.refused);
  }

  /** Ctrl/⌘ + an arrow on the canvas moves a freely placed node a step (Shift: four). */
  function placeKeys(e: KeyboardEvent): boolean {
    if (!commit || e.target !== e.currentTarget || e.nativeEvent.isComposing) return false;
    const arrow = ARROWS[e.key];
    if (!arrow || !(e.ctrlKey || e.metaKey) || e.altKey || selection.length !== 1) return false;
    if (nodeOf(doc, selected)?.layout?.position !== "absolute") return false;
    e.preventDefault();
    const measured = measureFor(selected);
    if (!measured) return true;
    const steps = e.shiftKey ? 4 : 1;
    const result = stepMove(measured.geometry, { x: arrow.x * steps, y: arrow.y * steps });
    commitLayout(
      selected,
      result.patch,
      format(h.placed, { value: insetText(result.inset, measured.geometry.unit) }),
      h.notPlaced,
    );
    return true;
  }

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

  // The design was drawn anew: its diagnostics are asked for again. `layout` changes with every
  // revision drawn and every box that moved (a width, a density, a direction, a theme's sizes).
  useEffect(() => {
    if (design.current && layout) onDrawn?.(design.current, shown, locale);
  }, [layout, shown, locale, onDrawn]);
  const boxes = current?.boxes;
  const selectedBox = boxes?.get(selected);
  // Handles for one selected node that has a box of its own; kept where they were while a new
  // revision is measured, so a handle that has focus keeps it.
  const selectedNode = selection.length === 1 ? nodeOf(doc, selected) : undefined;
  const standIn = design.current?.querySelector(
    `[data-wc-stand-in][data-genui-node="${CSS.escape(selected)}"]`,
  );
  const sizable =
    !!commit &&
    !!selectedNode &&
    selected !== doc.root &&
    boxlessReason(selectedNode.component) === undefined &&
    !standIn &&
    !editing &&
    !drop &&
    !lifted?.length;
  const handleBox = sizable ? (selectedBox ?? layout?.boxes.get(selected)) : undefined;
  const rtl = current?.rtl ?? layout?.rtl ?? false;
  // Handles that go fade where they were; with reduced motion they are simply gone.
  const [leaving, setLeaving] = useState<{ box: Box; rtl: boolean }>();
  const shownHandles = useRef<{ box: Box; rtl: boolean }>(undefined);
  const handlesShown = handleBox !== undefined;
  useEffect(() => {
    if (handlesShown) {
      setLeaving(undefined);
      return;
    }
    const was = shownHandles.current;
    shownHandles.current = undefined;
    if (was && surface.current && motionOf(surface.current, "fast")) setLeaving(was);
  }, [handlesShown, surface]);
  if (handleBox) shownHandles.current = { box: handleBox, rtl };
  const hoverBox = hover && !selection.includes(hover) ? boxes?.get(hover) : undefined;
  const dropBox = drop && boxes?.get(drop.container);
  const dropParent = drop && nodeOf(doc, drop.container);
  const placement = drop?.placement;
  const line = placement?.kind === "insert" ? placement.line : undefined;
  const gaps = placement?.kind === "insert" ? placement.gaps : undefined;
  const dropLabel = !placement
    ? ""
    : placement.kind === "insert"
      ? format(t.dropInto, {
          component: dropParent?.component ?? "",
          position: placement.at.index + 1,
        })
      : format(t.dropBeside, {
          layout: t.layoutNames[placement.layout],
          component: nodeOf(doc, placement.node)?.component ?? "",
        });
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
          onKeyDown={(e) => {
            if (!placeKeys(e)) onKeyDown(e);
          }}
        >
          <p id="wc-canvas-hint" className="wc-visually-hidden">
            {`${t.canvasHint} ${h.canvasHint}`}
          </p>
          <p id="wc-handles-hint" className="wc-visually-hidden">
            {h.hint}
          </p>
          <output className="wc-visually-hidden" data-unfilled="">
            {unfilled}
          </output>
          <div
            ref={surface}
            className="wc-surface"
            data-gesture={gesture ? "" : undefined}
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
                  key={`${key}|${ready}`}
                  catalog={rules}
                  components={{
                    ...standardComponents,
                    ...extendedComponents,
                    ...integrated.components,
                  }}
                  adapters={{ ...extendedAdapters, ...integrated.adapters }}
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
                // A freely placed node is placed where it is dragged, not moved in the order.
                if (
                  commit &&
                  plain &&
                  e.pointerType !== "touch" &&
                  id !== doc.root &&
                  nodeOf(doc, id)?.layout?.position === "absolute"
                )
                  placeFrom(e, id);
                else if (id === doc.root && e.pointerType === "mouse") marquee(e);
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
              {[...(flags ?? [])].map(([id, count]) => {
                const box = boxes?.get(id);
                return (
                  box && (
                    <div
                      key={`flag:${id}`}
                      className="wc-flagged"
                      data-flagged={id}
                      style={style(box)}
                    >
                      <span className="wc-flag">{`⚠ ${count}`}</span>
                    </div>
                  )
                );
              })}
              {shown.nodes.filter(isEmptyContainer).map((node) => {
                // An empty container says it takes a drop; drawn here, not in the design.
                const box = boxes?.get(node.id);
                return (
                  box && (
                    <div key={node.id} className="wc-empty-hint" style={style(box)}>
                      {t.emptyHere}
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
                <div
                  className="wc-selection"
                  data-selected={selected}
                  data-settled={settling ? "" : undefined}
                  style={style(selectedBox)}
                  onAnimationEnd={(e) => {
                    if (e.animationName === "wc-settle") setSettling(false);
                  }}
                >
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
              {lifted?.map((id) => {
                const box = boxes?.get(id);
                return box && <div key={id} className="wc-lifted" style={style(box)} />;
              })}
              {dropBox && (
                <div className="wc-drop" data-drop-target={drop?.container} style={style(dropBox)}>
                  <span className="wc-tag">{dropLabel}</span>
                </div>
              )}
              {placement?.kind === "beside" && (
                <div
                  className="wc-half"
                  data-beside={placement.layout}
                  style={style(placement.half)}
                />
              )}
              {line && <div className="wc-line" style={style(line)} />}
              {line && gaps && (
                <div className="wc-gap" style={{ left: line.right + 4, top: line.bottom + 2 }}>
                  {format(t.gaps, {
                    before: Math.round(gaps.previous / zoom),
                    after: Math.round(gaps.next / zoom),
                  })}
                </div>
              )}
              {gesture?.guides.map((guide) => (
                <div
                  key={`${guide.left},${guide.top},${guide.right},${guide.bottom}`}
                  className="wc-guide"
                  data-axis={guide.left === guide.right ? "x" : "y"}
                  style={style(guide)}
                />
              ))}
              {gesture && (
                <div
                  className="wc-readout"
                  data-snapped={gesture.snapped ? "" : undefined}
                  style={{ left: gesture.x + 12, top: gesture.y + 16 }}
                >
                  {gesture.text}
                  {gesture.hint && <span className="wc-readout-hint">{gesture.hint}</span>}
                </div>
              )}
            </div>
            {handleBox && selectedNode && (
              <Handles
                box={handleBox}
                rtl={rtl}
                hint="wc-handles-hint"
                nameOf={(handle) =>
                  format(h.name, {
                    handle: h.names[handle],
                    component: selectedNode.component,
                    size: size(handleBox),
                  })
                }
                onPointerDown={resizeFrom}
                onKeyDown={resizeKeys}
              />
            )}
            {!handleBox && leaving && (
              <Handles
                box={leaving.box}
                rtl={leaving.rtl}
                hint="wc-handles-hint"
                nameOf={() => ""}
                leaving
                onGone={() => setLeaving(undefined)}
              />
            )}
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
