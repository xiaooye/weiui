"use client";
import { toastPlace } from "@weiui/core";
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "../hooks/use-hydrated";
import type { PopupLayer } from "../hooks/use-popup-layer";

export const Region = /* @__PURE__ */ createContext<{
  className: string;
  style: CSSProperties;
} | null>(null);

/** A portal inherits React context but loses CSS inheritance. Restore only an explicit region. */
export function usePortalTheme(children: ReactNode) {
  const region = useContext(Region);
  return region ? (
    <div {...region} data-wui-theme-portal="">
      {children}
    </div>
  ) : (
    children
  );
}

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
  const content = usePortalTheme(children);
  if (layer.native) return children;
  if (layer.container === undefined || !hydrated) return null;
  return createPortal(content, layer.container ?? document.body);
}

/**
 * Renders a toaster where Core has the page's toasts shown (`toastPlace`): in an element an open
 * modal takes in, or where it is written. Which one takes its place on the page to tell: a mark
 * stands there first, before anything is painted, so that the toasts are rendered once. On the
 * server and in the render that hydrates the toaster is where it is written.
 */
export function ToastPortal({ children }: { children: ReactNode }) {
  const content = usePortalTheme(children);
  const hydrated = useHydrated();
  const mark = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<Element | null>();
  useLayoutEffect(() => {
    if (mark.current) setPlace(toastPlace(mark.current) ?? null);
  });
  if (!hydrated || place === null) return children;
  return place ? createPortal(content, place) : <span ref={mark} hidden />;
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
