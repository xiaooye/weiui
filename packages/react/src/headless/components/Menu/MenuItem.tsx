"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { useMenuContext } from "./MenuContext";

export interface MenuItemProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  onSelect?: () => void;
  /** Internal: injected by MenuContent */
  _menuIndex?: number;
}

export function MenuItem({ children, onSelect, _menuIndex, ...props }: MenuItemProps) {
  const { controller } = useMenuContext();

  return (
    <div {...domProps(controller.getItemProps(_menuIndex ?? 0, { onSelect }), props)}>
      {children}
    </div>
  );
}
