"use client";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { domProps } from "../../utils/dom-props";
import { TabsListContext, useTabsContext } from "./TabsContext";

export type TabsActivationMode = "automatic" | "manual";

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  orientation?: "horizontal" | "vertical";
  loop?: boolean;
  activationMode?: TabsActivationMode;
  /** The list element (a prop, as in React 19: it reaches the element through the rest props). */
  ref?: Ref<HTMLDivElement>;
}

export function TabsList({
  children,
  orientation = "horizontal",
  loop = true,
  activationMode = "automatic",
  ...props
}: TabsListProps) {
  const { controller } = useTabsContext();
  const list = { orientation, loop, activationMode };
  return (
    <TabsListContext.Provider value={list}>
      <div {...domProps(controller.getListProps(list), props)}>{children}</div>
    </TabsListContext.Provider>
  );
}
