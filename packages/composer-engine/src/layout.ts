import { type Component, isContainer } from "./catalog.js";
import type { Document } from "./document.js";
import { canPlace, childrenOf, type Destination } from "./editor.js";

export interface Point {
  x: number;
  y: number;
}
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export const isDrag = (start: Point, end: Point) =>
  Math.hypot(end.x - start.x, end.y - start.y) > 4;

/** All geometry is in viewport pixels. Hit the deepest Stack first, including empty ones.
 * Within a row use line and inline position so a wrapped row does not steal the next line. */
export function dropAt(
  doc: Document,
  boxes: ReadonlyMap<string, Box>,
  point: Point,
  moving?: string,
  rtl = false,
  adding?: Component,
): Destination | undefined {
  const nodes = new Map(doc.nodes.map((item) => [item.id, item]));
  const inside = (box: Box) =>
    point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
  const visit = (id: string): Destination | undefined => {
    const node = nodes.get(id);
    const box = boxes.get(id);
    if (!node || !isContainer(node.component) || !box || !inside(box)) return;
    const children = childrenOf(node);
    const row = node.props?.direction === "row";
    let index = children.length;
    for (const [i, child] of children.entries()) {
      const rect = boxes.get(child);
      if (!rect) continue;
      const childNode = nodes.get(child);
      if (inside(rect) && childNode && isContainer(childNode.component)) {
        // Keep a narrow edge for inserting next to this stack instead of inside it.
        const edge = row
          ? Math.min(point.x - rect.left, rect.right - point.x)
          : Math.min(point.y - rect.top, rect.bottom - point.y);
        if (edge > 8) return visit(child);
      }
      const midpoint = (rect.left + rect.right) / 2;
      const before = row
        ? point.y < rect.top ||
          (point.y <= rect.bottom && (rtl ? point.x > midpoint : point.x < midpoint))
        : point.y < (rect.top + rect.bottom) / 2;
      if (before && index === children.length) index = i;
    }
    return { parent: id, index };
  };
  const at = visit(doc.root);
  return at && canPlace(doc, at, moving, adding) ? at : undefined;
}
