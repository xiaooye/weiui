"use client";
import { type ReactNode, useRef } from "react";
import { MenuContext } from "./MenuContext";
import { useMenu } from "./use-menu";

export interface MenuProps {
  children: ReactNode;
}

export function Menu({ children }: MenuProps) {
  const controller = useMenu();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  return <MenuContext.Provider value={{ controller, triggerRef }}>{children}</MenuContext.Provider>;
}
