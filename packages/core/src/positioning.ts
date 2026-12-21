export type Placement =
  "top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | "left" | "right";

export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface SizeLike {
  width: number;
  height: number;
}
export interface PositioningOptions {
  placement?: Placement;
  offset?: number;
  viewport?: SizeLike;
  padding?: number;
}
export interface FloatingPosition {
  x: number;
  y: number;
  placement: Placement;
}

function alignX(anchor: RectLike, floating: SizeLike, placement: Placement): number {
  if (placement.endsWith("-start")) return anchor.x;
  if (placement.endsWith("-end")) return anchor.x + anchor.width - floating.width;
  return anchor.x + (anchor.width - floating.width) / 2;
}

export function computeFloatingPosition(
  anchor: RectLike,
  floating: SizeLike,
  options: PositioningOptions = {},
): FloatingPosition {
  const placement = options.placement ?? "bottom";
  const offset = options.offset ?? 8;
  let x = alignX(anchor, floating, placement);
  let y = anchor.y + anchor.height + offset;
  if (placement.startsWith("top")) y = anchor.y - floating.height - offset;
  if (placement === "left") {
    x = anchor.x - floating.width - offset;
    y = anchor.y + (anchor.height - floating.height) / 2;
  }
  if (placement === "right") {
    x = anchor.x + anchor.width + offset;
    y = anchor.y + (anchor.height - floating.height) / 2;
  }
  if (options.viewport) {
    const padding = options.padding ?? 8;
    x = Math.min(
      Math.max(x, padding),
      Math.max(padding, options.viewport.width - floating.width - padding),
    );
    y = Math.min(
      Math.max(y, padding),
      Math.max(padding, options.viewport.height - floating.height - padding),
    );
  }
  return { x, y, placement };
}

/**
 * The side of the anchor a floating element opens on. `start` and `end` follow the writing
 * direction (`start` is the left in a left-to-right page); `left` and `right` do not.
 */
export type FloatingSide = "top" | "bottom" | "start" | "end" | "left" | "right";
/** Where the floating element lines up along its side, in the writing direction. */
export type FloatingAlign = "start" | "center" | "end";

export interface FloatingPlacementOptions {
  /** @default "bottom" */
  side?: FloatingSide;
  /** @default "start" */
  align?: FloatingAlign;
  /** The gap between the anchor and the floating element, in pixels. @default 8 */
  offset?: number;
  /** How close to the viewport's edges the floating element may come, in pixels. @default 8 */
  padding?: number;
  /** The viewport it is to stay inside. */
  viewport: SizeLike;
  /** Whether the anchor is laid out right to left, which `start` and `end` follow. */
  rtl?: boolean;
}
export interface FloatingPlacement {
  x: number;
  y: number;
  /** The side of the anchor it ended up on, after flipping away from a lack of room. */
  side: "top" | "bottom" | "left" | "right";
}

/** The physical side a logical one stands for, right to left or not. */
export function physicalSide(side: FloatingSide, rtl = false): FloatingPlacement["side"] {
  if (side === "start") return rtl ? "right" : "left";
  if (side === "end") return rtl ? "left" : "right";
  return side;
}

const OPPOSITE = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

/**
 * Where a floating element of `floating`'s size goes beside `anchor`, as the browser's anchor
 * positioning would put it: on `side`, lined up by `align`, flipped to the other side when it has
 * no room where asked and more there, then moved along its side to stay `padding` inside the
 * viewport. The measured stand-in for CSS anchor positioning, and the same placement.
 */
export function placeFloating(
  anchor: RectLike,
  floating: SizeLike,
  options: FloatingPlacementOptions,
): FloatingPlacement {
  const offset = options.offset ?? 8;
  const padding = options.padding ?? 8;
  const { viewport } = options;
  const align = options.align ?? "start";
  const wanted = physicalSide(options.side ?? "bottom", options.rtl);
  const vertical = (side: FloatingPlacement["side"]) => side === "top" || side === "bottom";
  /** The room on each side of the anchor, less the gap and the padding. */
  const room = {
    top: anchor.y - offset - padding,
    bottom: viewport.height - (anchor.y + anchor.height) - offset - padding,
    left: anchor.x - offset - padding,
    right: viewport.width - (anchor.x + anchor.width) - offset - padding,
  };
  const need = (side: FloatingPlacement["side"]) =>
    vertical(side) ? floating.height : floating.width;
  const other = OPPOSITE[wanted];
  const side = room[wanted] < need(wanted) && room[other] > room[wanted] ? other : wanted;

  let x: number;
  let y: number;
  if (vertical(side)) {
    y = side === "bottom" ? anchor.y + anchor.height + offset : anchor.y - floating.height - offset;
    // Along a top or bottom side, `start` is the anchor's left edge, or its right one in RTL.
    const leftEdge = (align === "start") !== (options.rtl === true);
    x =
      align === "center"
        ? anchor.x + (anchor.width - floating.width) / 2
        : leftEdge
          ? anchor.x
          : anchor.x + anchor.width - floating.width;
  } else {
    x = side === "right" ? anchor.x + anchor.width + offset : anchor.x - floating.width - offset;
    y =
      align === "center"
        ? anchor.y + (anchor.height - floating.height) / 2
        : align === "start"
          ? anchor.y
          : anchor.y + anchor.height - floating.height;
  }
  const clampTo = (value: number, size: number, limit: number) =>
    Math.min(Math.max(value, padding), Math.max(padding, limit - size - padding));
  return {
    x: clampTo(x, floating.width, viewport.width),
    y: clampTo(y, floating.height, viewport.height),
    side,
  };
}
