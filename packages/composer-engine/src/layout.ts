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

/** Whether children are laid out in a row: two consecutive ones side by side, overlapping
 * vertically. Read off their boxes, so it holds for any container (a wrapped row included). */
function inRow(boxes: readonly Box[]): boolean {
  for (let i = 1; i < boxes.length; i++) {
    const a = boxes[i - 1] as Box;
    const b = boxes[i] as Box;
    const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    const apart = b.left >= a.right - 1 || b.right <= a.left + 1;
    if (overlap > 0 && apart) return true;
  }
  return false;
}

/** All geometry is in viewport pixels. Hit the deepest container that takes the node first,
 * including empty ones; one that does not take it passes the drop to the container around it.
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
  // `null`: the drop is where the moving node already is, and nothing changes.
  const visit = (id: string): Destination | null | undefined => {
    const node = nodes.get(id);
    const box = boxes.get(id);
    if (!node || !isContainer(node.component) || !box || !inside(box) || id === moving) return;
    const children = childrenOf(node).flatMap((child) => {
      const rect = boxes.get(child);
      return rect ? [{ child, rect, index: childrenOf(node).indexOf(child) }] : [];
    });
    const row = inRow(children.map(({ rect }) => rect));
    let index = childrenOf(node).length;
    for (const { child, rect, index: at } of children) {
      const childNode = nodes.get(child);
      if (inside(rect) && childNode && isContainer(childNode.component)) {
        // Keep a narrow edge for inserting next to this container instead of inside it.
        const edge = row
          ? Math.min(point.x - rect.left, rect.right - point.x)
          : Math.min(point.y - rect.top, rect.bottom - point.y);
        if (edge > 8) {
          const inner = visit(child);
          if (inner !== undefined) return inner;
        }
      }
      const midpoint = (rect.left + rect.right) / 2;
      const before = row
        ? point.y < rect.top ||
          (point.y <= rect.bottom && (rtl ? point.x > midpoint : point.x < midpoint))
        : point.y < (rect.top + rect.bottom) / 2;
      if (before && index === childrenOf(node).length) index = at;
    }
    const at = { parent: id, index };
    const own = moving === undefined ? -1 : childrenOf(node).indexOf(moving);
    if (own !== -1 && (index === own || index === own + 1)) return null;
    return canPlace(doc, at, moving, adding) ? at : undefined;
  };
  return visit(doc.root) ?? undefined;
}
