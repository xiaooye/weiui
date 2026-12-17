"use client";
import { type ButtonHTMLAttributes, type ReactNode, type Ref, useContext } from "react";
import { useUniqueValue } from "../../hooks/use-diagnostics";
import { domProps } from "../../utils/dom-props";
import { TabsListContext, useTabsContext } from "./TabsContext";

export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  children: ReactNode;
  /** The trigger element (a prop, as in React 19: it reaches the element through the rest props). */
  ref?: Ref<HTMLButtonElement>;
}

export function TabsTrigger({ value, children, ...props }: TabsTriggerProps) {
  const { controller } = useTabsContext();
  const list = useContext(TabsListContext);
  useUniqueValue(controller, "Tabs", "TabsTrigger", value);
  return (
    <button {...domProps(controller.getTriggerProps(value, props.disabled, list), props)}>
      {children}
    </button>
  );
}
