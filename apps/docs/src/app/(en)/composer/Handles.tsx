"use client";

import {
  type Box,
  childrenOf,
  type DesignNode,
  type Document,
  flowIn,
  parentOf,
} from "@weiui/composer-engine";
import { type GenLayout, layoutStyle } from "@weiui/genui/layout";
import type { KeyboardEvent, PointerEvent } from "react";
import { nodeOf } from "./model";
import {
  fillOffered,
  type Geometry,
  type Handle,
  handleTargets,
  type Link,
  outward,
  type Target,
} from "./resize-model";

/*
 * The selected node's resize handles, and what a direct manipulation reads off the drawn design:
 * the node's box and its parent's, the room its parent gives it, the spacing unit, and a preview
 * that writes a layout's declarations on the node's element until the gesture ends.
 */

/** The node's element in the design (not a stand-in the canvas drew for it). */
export function elementOf(design: ParentNode, id: string): HTMLElement | null {
  return design.querySelector<HTMLElement>(
    `[data-genui-node="${CSS.escape(id)}"]:not([data-wc-stand-in])`,
  );
}

const drawn = (element: Element) => {
  const rect = element.getBoundingClientRect();
  return rect.right - rect.left > 0 && rect.bottom - rect.top > 0;
};

/** The element its box is measured against: the nearest drawn ancestor, and for a placed node the
 * nearest one that is positioned (its containing block). */
function containerOf(element: HTMLElement, placed: boolean): HTMLElement | undefined {
  let first: HTMLElement | undefined;
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (getComputedStyle(at).display === "contents" || !drawn(at)) continue;
    first ??= at;
    if (!placed) return at;
    if (getComputedStyle(at).position !== "static" || at.classList.contains("wc-frame")) return at;
  }
  return first;
}

const px = (value: string) => Number.parseFloat(value) || 0;

/** The node and its ancestors to the root, as far as the room each is given goes. */
function linksOf(doc: Document, node: DesignNode): Link[] {
  const chain: Link[] = [];
  for (let at: DesignNode | undefined = node; at; at = parentOf(doc, at.id)) {
    const parent = parentOf(doc, at.id);
    if (!parent) {
      chain.push({ layout: at.layout });
      break;
    }
    const { flow, wrap } = flowIn(parent);
    chain.push({
      layout: at.layout,
      flow,
      wrap,
      ...(parent.props ? { parentProps: parent.props } : {}),
    });
  }
  return chain;
}

/** Design pixels in one spacing unit: `--wui-spacing-1` as the design resolves it, 4 by default. */
export function unitOf(element: Element): number {
  const raw = getComputedStyle(element).getPropertyValue("--wui-spacing-1").trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value) || value <= 0) return 4;
  if (raw.endsWith("rem"))
    return value * (px(getComputedStyle(document.documentElement).fontSize) || 16);
  return raw.endsWith("px") ? value : 4;
}

/** A client rectangle in design pixels: divided by the zoom, the origin left where it is. */
const scaled = (rect: Box, zoom: number): Box => ({
  left: rect.left / zoom,
  top: rect.top / zoom,
  right: rect.right / zoom,
  bottom: rect.bottom / zoom,
});

export interface Preview {
  /** Draws the node with this layout instead of its own. */
  show(layout: GenLayout | undefined): void;
  /** Puts the element back as the renderer left it. */
  restore(): void;
}

/** Writes a layout's declarations on the node's element, as GenUI would draw them. */
function previewOf(doc: Document, node: DesignNode, element: HTMLElement): Preview {
  const parent = flowIn(parentOf(doc, node.id));
  const context = {
    wrap: parent.wrap,
    flow: flowIn(node).flow,
    absoluteChild: childrenOf(node).some((id) => nodeOf(doc, id)?.layout?.position === "absolute"),
  };
  const saved = element.getAttribute("style");
  const own = Object.keys(layoutStyle(node.layout, parent.flow, context));
  const restore = () => {
    if (saved === null) element.removeAttribute("style");
    else element.setAttribute("style", saved);
  };
  return {
    show(layout) {
      restore();
      for (const name of own) element.style.removeProperty(name);
      for (const [name, value] of Object.entries(layoutStyle(layout, parent.flow, context)))
        element.style.setProperty(name, value);
    },
    restore,
  };
}

export interface Measured {
  geometry: Geometry;
  /** Its siblings' boxes, in design pixels: what a placed node aligns with. */
  siblings: Box[];
  preview: Preview;
}

/** What a gesture on node `id` needs, read off the drawn design; none for a node with no box. */
export function measureNode(
  doc: Document,
  id: string,
  design: ParentNode,
  zoom: number,
  rtl: boolean,
): Measured | undefined {
  const node = nodeOf(doc, id);
  const element = elementOf(design, id);
  if (!node || !element || !drawn(element)) return undefined;
  const scale = zoom || 1;
  const placed = node.layout?.position === "absolute";
  const container = containerOf(element, placed);
  if (!container) return undefined;
  const style = getComputedStyle(container);
  const outer = scaled(container.getBoundingClientRect(), scale);
  // Percentages and insets of a placed node measure against the padding box, in flow the content box.
  const padding: Box = {
    left: outer.left + px(style.borderLeftWidth),
    top: outer.top + px(style.borderTopWidth),
    right: outer.right - px(style.borderRightWidth),
    bottom: outer.bottom - px(style.borderBottomWidth),
  };
  const content: Box = {
    left: padding.left + px(style.paddingLeft),
    top: padding.top + px(style.paddingTop),
    right: padding.right - px(style.paddingRight),
    bottom: padding.bottom - px(style.paddingBottom),
  };
  const parent = placed ? padding : content;
  const room = { width: parent.right - parent.left, height: parent.bottom - parent.top };
  const chain = linksOf(doc, node);
  const fills = {
    width: fillOffered(chain, "width"),
    height: fillOffered(chain, "height"),
  };
  const flex = style.display.endsWith("flex");
  const main = !placed && flex ? (style.flexDirection.startsWith("row") ? "width" : "height") : "";
  if (main) {
    // Along its parent's line, fill shares what its siblings that do not fill and the gaps leave
    // with the siblings that fill too.
    const others = [...container.children].filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        child !== element &&
        !child.contains(element) &&
        getComputedStyle(child).position !== "absolute" &&
        drawn(child),
    );
    let sharing = 1;
    const used = others.reduce((sum, child) => {
      const other = child.dataset.genuiNode;
      if (other && nodeOf(doc, other)?.layout?.[main] === "fill") {
        sharing += 1;
        return sum;
      }
      const box = scaled(child.getBoundingClientRect(), scale);
      return sum + (main === "width" ? box.right - box.left : box.bottom - box.top);
    }, 0);
    const gap = px(main === "width" ? style.columnGap : style.rowGap);
    room[main] = Math.max(0, room[main] - used - gap * others.length) / sharing;
  } else if (!placed && style.display.endsWith("grid")) {
    // In a grid, fill takes its cells: equal columns, as the drawn tracks give them.
    const tracks = style.gridTemplateColumns.split(" ").map(px);
    const track = tracks[0] ?? 0;
    const span = Math.min(tracks.length, node.layout?.span?.columns ?? 1);
    const cells = track * span + px(style.columnGap) * (span - 1);
    if (track > 0 && tracks.every((each) => Math.abs(each - track) < 1)) room.width = cells;
    else fills.width = false;
  }
  const parentNode = parentOf(doc, id);
  const flow = flowIn(parentNode).flow;
  const siblings = (parentNode ? childrenOf(parentNode) : [])
    .filter((other) => other !== id)
    .flatMap((other) => {
      const found = elementOf(design, other);
      return found && drawn(found) ? [scaled(found.getBoundingClientRect(), scale)] : [];
    });
  return {
    geometry: {
      layout: node.layout,
      rtl,
      box: scaled(element.getBoundingClientRect(), scale),
      parent,
      room,
      fills,
      unit: unitOf(element),
      cross: flow === "row" || flow === "grid" ? "height" : "width",
    },
    siblings,
    preview: previewOf(doc, node, element),
  };
}

const CURSORS = { "0": "ew-resize", "1": "nwse-resize", "-1": "nesw-resize" } as const;
function cursorOf(handle: Handle, rtl: boolean) {
  const { x, y } = outward(handle, rtl);
  if (x === 0) return "ns-resize";
  return CURSORS[String(x * y) as keyof typeof CURSORS];
}

interface Props {
  /** The node's box on the surface, in its pixels. */
  box: Box;
  rtl: boolean;
  /** Each handle's accessible name: it names the node too. */
  nameOf(handle: Handle): string;
  /** The id of what the keys do. */
  hint: string;
  /** Drawn as it goes: no control, nothing to reach, removed when its motion ends. */
  leaving?: boolean;
  onGone?(): void;
  onPointerDown?(e: PointerEvent<HTMLButtonElement>, handle: Handle): void;
  onKeyDown?(e: KeyboardEvent<HTMLButtonElement>, handle: Handle): void;
}

/** A target's place on the handles' layer, and its square's at the point it moves. */
const placeOf = (target: Target) => ({
  left: target.left,
  top: target.top,
  width: target.width,
  height: target.height,
});
const markOf = (target: Target) => ({ left: target.mark.x, top: target.mark.y });

/**
 * The handles on a node's box: its corners, and its edges' middles where they fit between the
 * corners (`handleTargets`), each a button with a name, in the order Tab reaches them. Each is a
 * 24 × 24 px target (WCAG 2.5.8) outside its edge but for a sliver, around a smaller square drawn
 * on the edge, so a press on the node itself reaches the node.
 */
export function Handles({
  box,
  rtl,
  nameOf,
  hint,
  leaving,
  onGone,
  onPointerDown,
  onKeyDown,
}: Props) {
  const place = {
    left: box.left,
    top: box.top,
    width: Math.max(0, box.right - box.left),
    height: Math.max(0, box.bottom - box.top),
  };
  const targets = handleTargets(place.width, place.height, rtl);
  if (leaving)
    return (
      <div
        className="wc-handles"
        data-leaving=""
        aria-hidden="true"
        style={place}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) onGone?.();
        }}
      >
        {targets.map((target) => (
          <span key={target.handle} className="wc-handle-point" style={placeOf(target)}>
            <span className="wc-handle-mark" style={markOf(target)} />
          </span>
        ))}
      </div>
    );
  return (
    <div className="wc-handles" style={place}>
      {targets.map((target) => (
        <button
          key={target.handle}
          type="button"
          className="wc-handle-point"
          data-handle={target.handle}
          aria-label={nameOf(target.handle)}
          aria-describedby={hint}
          style={{ ...placeOf(target), cursor: cursorOf(target.handle, rtl) }}
          onPointerDown={(e) => onPointerDown?.(e, target.handle)}
          onKeyDown={(e) => onKeyDown?.(e, target.handle)}
        >
          <span className="wc-handle-mark" style={markOf(target)} />
        </button>
      ))}
    </div>
  );
}
