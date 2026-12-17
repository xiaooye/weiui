"use client";
import { type ButtonHTMLAttributes, type ReactNode, useContext } from "react";
import { domProps } from "../../utils/dom-props";
import { TabsListContext, useTabsContext } from "./TabsContext";

export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  children: ReactNode;
}

export function TabsTrigger({ value, children, ...props }: TabsTriggerProps) {
  const { controller } = useTabsContext();
  const list = useContext(TabsListContext);
  return (
    <button {...domProps(controller.getTriggerProps(value, props.disabled, list), props)}>
      {children}
    </button>
  );
}
