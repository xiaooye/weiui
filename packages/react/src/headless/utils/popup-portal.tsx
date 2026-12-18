"use client";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import type { PopupLayer } from "../hooks/use-popup-layer";

/**
 * Renders a popup where `usePopupLayer` says: in place while it is in the top layer, otherwise
 * through a portal into the overlay its control is in, or the body.
 */
export function PopupPortal({ layer, children }: { layer: PopupLayer; children: ReactNode }) {
  if (layer.native) return children;
  const target = layer.container ?? (typeof document === "undefined" ? null : document.body);
  return target === null ? null : createPortal(children, target);
}
