import { type FloatingAlign, type FloatingSide, overlayContainer } from "@weiui/core";
import type { RefObject } from "react";
import { useOverlayLayer } from "./use-overlay-layer";

export interface UsePopupLayerOptions {
  /** The control the popup opens from and is placed against: its trigger, its field. */
  anchor: RefObject<HTMLElement | null>;
  /** @default "bottom" */
  side?: FloatingSide;
  /** @default "start" */
  align?: FloatingAlign;
  /** The gap between the control and the popup, in pixels. @default 8 */
  offset?: number;
  /** At least as wide as the control. @default false */
  matchWidth?: boolean;
}

export interface PopupLayer {
  /** It is in the top layer: rendered in place. */
  native: boolean;
  /**
   * Where to render it otherwise (through a portal): into the overlay its control is in — so
   * that a dialog it opens in still holds it, its focus trap and its inside — or the body. `null`
   * while it is in the top layer, and on the server.
   */
  container: Element | null;
}

/**
 * A popup — a date picker's calendar, a suggestion list, a speed dial's actions — shown as every
 * other overlay is, through Core's `openLayer`: in the top layer, rendered in place and anchored
 * by CSS where the browser can; otherwise portaled into the overlay it opened inside (see
 * `PopupLayer.container`), stacked above it, and placed by Core's measuring. Either way the
 * stylesheet's enter and exit motion applies. Runs before paint, before the effects that move
 * focus into the content.
 */
export function usePopupLayer(
  content: RefObject<HTMLElement | null>,
  open: boolean,
  options: UsePopupLayerOptions,
): PopupLayer {
  const { native } = useOverlayLayer(content, open, { ...options, measure: true });
  // Read as the popup renders, once its control is on the page; never on the server.
  const container =
    native || !open || typeof document === "undefined"
      ? null
      : overlayContainer(options.anchor.current);
  return { native, container };
}
