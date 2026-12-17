"use client";

import {
  arrow,
  autoUpdate,
  flip,
  offset,
  type Placement,
  shift,
  type UseFloatingReturn,
  useFloating,
} from "@floating-ui/react";
import { type MutableRefObject, useLayoutEffect, useState } from "react";

/**
 * The side of the reference the floating element opens on. `start` / `end` follow the reference's
 * writing direction (`start` is the left in a left-to-right page); `left` / `right` do not.
 */
export type FloatingSide = "top" | "bottom" | "start" | "end" | "left" | "right";
/** Where the floating element lines up along its side. */
export type FloatingAlign = "start" | "center" | "end";

export interface UseFloatingMenuOptions {
  open: boolean;
  /** @default "bottom" */
  side?: FloatingSide;
  /** @default "start" */
  align?: FloatingAlign;
  offsetPx?: number;
  collisionPadding?: number;
  /** Optional ref to an arrow element; if provided, arrow middleware is enabled. */
  arrowRef?: MutableRefObject<HTMLElement | null>;
}

/** The physical side a logical one stands for, in a right-to-left page or not. */
function physicalSide(side: FloatingSide, rtl: boolean): "top" | "bottom" | "left" | "right" {
  if (side === "start") return rtl ? "right" : "left";
  if (side === "end") return rtl ? "left" : "right";
  return side;
}

function toPlacement(side: FloatingSide, align: FloatingAlign, rtl: boolean): Placement {
  const physical = physicalSide(side, rtl);
  return align === "center" ? physical : `${physical}-${align}`;
}

export function useFloatingMenu(options: UseFloatingMenuOptions): UseFloatingReturn {
  const {
    open,
    side = "bottom",
    align = "start",
    offsetPx = 4,
    collisionPadding = 8,
    arrowRef,
  } = options;
  // Only a logical side needs the page's direction, read from the reference once it is there.
  const [rtl, setRtl] = useState(false);
  const middleware = [
    offset(offsetPx),
    flip({ padding: collisionPadding }),
    shift({ padding: collisionPadding }),
  ];
  if (arrowRef) {
    middleware.push(arrow({ element: arrowRef }));
  }
  const floating = useFloating({
    open,
    placement: toPlacement(side, align, rtl),
    whileElementsMounted: autoUpdate,
    middleware,
  });
  const reference = floating.refs.reference;
  const logical = side === "start" || side === "end";
  useLayoutEffect(() => {
    if (!open || !logical) return;
    const element = reference.current;
    if (element instanceof Element) setRtl(getComputedStyle(element).direction === "rtl");
  }, [open, logical, reference]);
  return floating;
}
