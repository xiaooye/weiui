"use client";
import type { HTMLAttributes, ReactNode } from "react";
import { domProps } from "../../utils/dom-props";
import { TabsContext } from "./TabsContext";
import { useTabs } from "./use-tabs";

export interface TabsProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export function Tabs({ children, defaultValue = "", value, onValueChange, ...rest }: TabsProps) {
  const controller = useTabs({ id: rest.id, defaultValue, value, onValueChange });
  return (
    <TabsContext.Provider value={{ controller }}>
      <div {...domProps(controller.getRootProps(), rest)}>{children}</div>
    </TabsContext.Provider>
  );
}
