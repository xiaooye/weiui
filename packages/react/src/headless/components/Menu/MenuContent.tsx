"use client";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
import { useOverlayLayer } from "../../hooks/use-overlay-layer";
import { domProps } from "../../utils/dom-props";
import { useMenuContext } from "./MenuContext";
import { numberMenuItems, useMenuContent } from "./use-menu";

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function MenuContent({ children, ...props }: MenuContentProps) {
  const menu = useMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const items = numberMenuItems(menu.controller, children);

  // In the top layer, anchored below the trigger, where the browser can do both; in the page's
  // flow otherwise.
  useOverlayLayer(contentRef, menu.controller.isOpen(), {
    anchor: menu.triggerRef,
    requireAnchor: true,
    offset: 4,
    onDismiss: () => menu.controller.close(),
  });
  useMenuContent(menu, contentRef);

  if (!menu.controller.isOpen()) return null;

  return (
    <div ref={contentRef} {...domProps(menu.controller.getContentProps(), props)}>
      {items}
    </div>
  );
}
