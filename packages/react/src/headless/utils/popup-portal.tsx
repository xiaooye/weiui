"use client";
import { type ReactNode, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "../hooks/use-hydrated";
import type { PopupLayer } from "../hooks/use-popup-layer";

/**
 * Renders a popup where `usePopupLayer` says: in place while it is in the top layer, otherwise
 * through a portal into the overlay its control is in, or the body. A `container` of `undefined`
 * is one not known yet (`usePortalTarget`): nothing is rendered until it is. Nor is anything
 * rendered through a portal on the server or in the render that hydrates (`useHydrated`): the
 * server has no page to put it in, so the content comes once the page is hydrated.
 */
export function PopupPortal({
  layer,
  children,
}: {
  layer: Pick<PopupLayer, "native"> & { container: Element | null | undefined };
  children: ReactNode;
}) {
  const hydrated = useHydrated();
  if (layer.native) return children;
  if (layer.container === undefined || !hydrated) return null;
  return createPortal(children, layer.container ?? document.body);
}

/**
 * Where a portal's content goes off the top layer: the element `to` selects (a CSS selector),
 * `null` to stay where it is written — while `inline`, or when `to` selects nothing — and
 * `undefined` while that is not known yet. A selector that finds nothing as the first render runs
 * is looked up again once that render is on the page: it may name an element of the same render.
 * It is looked up again after each render, so a target that comes later is found then. On the
 * server and in the render that hydrates, where nothing goes through a portal, it is not known yet
 * (`undefined`): the content is shown in the render after, so what runs once it is shown (the
 * dialog opened, focus moved) finds it on the page.
 */
export function usePortalTarget(to: string, inline: boolean): Element | null | undefined {
  const hydrated = useHydrated();
  const [target, setTarget] = useState<Element | null | undefined>(() =>
    inline
      ? null
      : typeof document === "undefined"
        ? undefined
        : (document.querySelector(to) ?? undefined),
  );
  useLayoutEffect(() => {
    const found = inline ? null : document.querySelector(to);
    if (found !== target) setTarget(found);
  });
  return inline || hydrated ? target : undefined;
}
