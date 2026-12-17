import {
  type FloatingAlign,
  type FloatingSide,
  type LayerSupport,
  layerSupport,
  lockPageScroll,
  openLayer,
  physicalSide,
} from "@weiui/core";
import {
  type CSSProperties,
  type RefObject,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { useLatest } from "./use-core-controller";

const noSubscription = () => () => {};
/** What the browser can do, as a string React can compare: modal, popover, anchor. */
const supportKey = () => {
  const support = layerSupport(document);
  return `${Number(support.modal)}${Number(support.popover)}${Number(support.anchor)}`;
};
/** On the server, and while hydrating: the fallback path, which renders the same everywhere. */
const FALLBACK_KEY = "000";

/**
 * What this page's browser can do for an overlay (see Core's `layerSupport`). The fallback path
 * on the server and while hydrating; the page's own answer from then on.
 */
export function useLayerSupport(): LayerSupport {
  const key = useSyncExternalStore(noSubscription, supportKey, () => FALLBACK_KEY);
  return useMemo(
    () => ({ modal: key[0] === "1", popover: key[1] === "1", anchor: key[2] === "1" }),
    [key],
  );
}

export interface UseOverlayLayerOptions {
  /** A modal: a `<dialog>` shown with `showModal()`. Otherwise a manual popover. */
  modal?: boolean;
  /** The element it is placed against, where the browser anchors it. */
  anchor?: RefObject<Element | null> | (() => Element | null | undefined);
  side?: FloatingSide;
  align?: FloatingAlign;
  offset?: number;
  matchWidth?: boolean;
  /** Keeps the page behind it from scrolling while it is open (a modal's). */
  lockScroll?: boolean;
  /** The browser closed a modal on its own: asked as of an Escape. */
  onDismiss?: () => void;
  /**
   * Into the top layer only where the browser also anchors it: for content that has no measured
   * position of its own to fall back to, and stays in the page's flow instead. @default false
   */
  requireAnchor?: boolean;
}

export interface OverlayLayer {
  /** It goes in the top layer: rendered in place, not through a portal. */
  native: boolean;
  /**
   * Core places it — the browser's anchor positioning, or a measured position in the top layer —
   * and not Floating UI, which places it only on the fallback path.
   */
  anchored: boolean;
}

/**
 * Shows `content` as an overlay while `open`, through Core's `openLayer`: in the top layer where
 * the browser can, anchored where it can, and otherwise left to the component — its portal, its
 * Floating UI position. Runs before paint, before the effects that move focus into the content.
 */
export function useOverlayLayer(
  content: RefObject<HTMLElement | null>,
  open: boolean,
  options: UseOverlayLayerOptions = {},
): OverlayLayer {
  const support = useLayerSupport();
  const hasAnchor = options.anchor !== undefined;
  const enabled = options.requireAnchor !== true || (support.anchor && hasAnchor);
  const native = enabled && (options.modal ? support.modal : support.popover);
  const anchored = hasAnchor && (support.anchor || native);
  const latest = useLatest(options);
  const { modal = false, side, align, offset, matchWidth, lockScroll = false } = options;
  useLayoutEffect(() => {
    const element = content.current;
    if (!open || element === null || !enabled) return;
    const anchor = latest.current.anchor;
    const anchorElement = !anchored
      ? null
      : typeof anchor === "function"
        ? (anchor() ?? null)
        : (anchor?.current ?? null);
    const layer = openLayer(element, {
      modal,
      anchor: anchorElement,
      side,
      align,
      offset,
      matchWidth,
      // Measured by Core in the top layer where the browser cannot anchor it; by Floating UI,
      // outside it.
      measure: native,
      onDismiss: () => latest.current.onDismiss?.(),
    });
    const unlock = lockScroll ? lockPageScroll(element.ownerDocument) : undefined;
    return () => {
      unlock?.();
      layer.close();
    };
  }, [
    open,
    content,
    latest,
    enabled,
    native,
    modal,
    anchored,
    side,
    align,
    offset,
    matchWidth,
    lockScroll,
  ]);
  return { native, anchored };
}

/** The physical side an arrow sits against: the side asked for, in the trigger's direction. */
export function arrowSide(
  side: FloatingSide,
  reference: unknown,
): "top" | "bottom" | "left" | "right" {
  const rtl =
    typeof Element !== "undefined" &&
    reference instanceof Element &&
    getComputedStyle(reference).direction === "rtl";
  return physicalSide(side, rtl);
}

/**
 * An arrow placed by the browser against its overlay's anchor (the overlay's own
 * `position-anchor`, inherited): its middle at the trigger's middle. A flip the browser makes is
 * not followed: the arrow stays on the side asked for.
 */
export function anchoredArrow(
  side: "top" | "bottom" | "left" | "right",
  size: number,
): CSSProperties {
  const vertical = side === "top" || side === "bottom";
  return {
    positionAnchor: "inherit",
    [vertical ? "left" : "top"]: `calc(anchor(center) - ${size / 2}px)`,
  } as CSSProperties;
}
