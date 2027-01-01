import {
  controlOf,
  type FloatingAlign,
  type FloatingSide,
  type LayerSupport,
  layerSupport,
  lockPageScroll,
  openLayer,
  openUnanchoredLayer,
  physicalSide,
} from "@weiui/core";
import {
  type CSSProperties,
  type RefObject,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { useLatest } from "./use-core-controller";
import { OverlayContext } from "./use-outside-press";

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
  /**
   * Placed against the control that names the content (`aria-controls`, `aria-describedby`; Core's
   * `controlOf`), when no `anchor` is given: for a part that holds no reference to its trigger.
   */
  anchored?: boolean;
  side?: FloatingSide;
  align?: FloatingAlign;
  offset?: number;
  /** The space it keeps from the viewport's edges as it is placed, in pixels. @default 8 */
  padding?: number;
  matchWidth?: boolean;
  /** Keeps the page behind it from scrolling while it is open (a modal's). */
  lockScroll?: boolean;
  /**
   * The browser asks for it to close (Android's back), or closed a modal on its own: asked as of an
   * Escape. Without it back is the page's, so a tooltip has none.
   */
  onDismiss?: () => void;
  /**
   * Into the top layer only where the browser also anchors it: for content that has no measured
   * position of its own to fall back to, and stays in the page's flow instead. @default false
   */
  requireAnchor?: boolean;
  /**
   * Placed by Core on the fallback path too, by measuring against the anchor: for content with no
   * placement of its own (no Floating UI) to fall back to. @default false
   */
  measure?: boolean;
  /**
   * The backdrop rendered beside the content on the fallback path (a modal's overlay): Core stacks
   * it with the content, above every overlay open before them.
   */
  backdrop?: RefObject<HTMLElement | null>;
}

export interface OverlayLayer {
  /** It goes in the top layer: rendered in place, not through a portal. */
  native: boolean;
  /**
   * Core places it — the browser's anchor positioning, or a measured position (in the top layer,
   * or on the fallback path when asked to) — and not Floating UI.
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
  return useLayer(openLayer, controlOf, content, open, options);
}

/** What `useUnanchoredLayer` takes: `useOverlayLayer`'s options but those of a placement. */
export type UseUnanchoredLayerOptions = Pick<
  UseOverlayLayerOptions,
  "modal" | "lockScroll" | "onDismiss" | "backdrop"
>;

const noControl = () => null;

/**
 * `useOverlayLayer` for an overlay that is placed against nothing (a dialog, a drawer, a command
 * palette): through Core's `openUnanchoredLayer`, which brings none of the placement with it.
 */
export function useUnanchoredLayer(
  content: RefObject<HTMLElement | null>,
  open: boolean,
  options: UseUnanchoredLayerOptions = {},
): OverlayLayer {
  return useLayer(openUnanchoredLayer, noControl, content, open, options);
}

/** The hook both are: `show` opens the layer, `controlFor` finds the control an anchored one names. */
function useLayer(
  show: typeof openLayer,
  controlFor: typeof controlOf,
  content: RefObject<HTMLElement | null>,
  open: boolean,
  options: UseOverlayLayerOptions,
): OverlayLayer {
  const support = useLayerSupport();
  const hasAnchor = options.anchor !== undefined || options.anchored === true;
  const enabled = options.requireAnchor !== true || (support.anchor && hasAnchor);
  const native = enabled && (options.modal ? support.modal : support.popover);
  const measured = options.measure === true;
  const anchored = hasAnchor && (support.anchor || native || measured);
  const latest = useLatest(options);
  // The overlay this one is rendered inside, in React's tree: on the fallback path, where a
  // portal takes it out of that one on the page, Core still stacks it above that one.
  const enclosing = useContext(OverlayContext);
  const { modal = false, side, align, offset, padding, matchWidth, lockScroll = false } = options;
  useLayoutEffect(() => {
    const element = content.current;
    if (!open || element === null || !enabled) return;
    const anchor = latest.current.anchor;
    const anchorElement = !anchored
      ? null
      : anchor === undefined
        ? controlFor(element)
        : typeof anchor === "function"
          ? (anchor() ?? null)
          : (anchor.current ?? null);
    const layer = show(element, {
      modal,
      anchor: anchorElement,
      side,
      align,
      offset,
      padding,
      matchWidth,
      // Measured by Core in the top layer where the browser cannot anchor it; outside it, by
      // Core when asked to, by Floating UI otherwise.
      measure: native || measured,
      backdrop: latest.current.backdrop?.current ?? null,
      within: () => enclosing?.content?.current,
      onDismiss: latest.current.onDismiss && (() => latest.current.onDismiss?.()),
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
    measured,
    modal,
    anchored,
    side,
    align,
    offset,
    padding,
    matchWidth,
    lockScroll,
    enclosing,
    show,
    controlFor,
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
