"use client";
import { type HTMLAttributes, type ReactNode, useRef } from "react";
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

  useMenuContent(menu, contentRef);

  if (!menu.controller.isOpen()) return null;

  return (
    <div ref={contentRef} {...domProps(menu.controller.getContentProps(), props)}>
      {items}
    </div>
  );
}
