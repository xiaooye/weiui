import type { TabsController, TabsListOptions } from "@weiui/core";
import { createContext, useContext } from "react";

/**
 * A new object on every render of the tabs, so that every part under them renders again and reads
 * the controller afresh.
 */
export interface TabsContextValue {
  controller: TabsController;
}

export const TabsContext = createContext<TabsContextValue | null>(null);

export function useTabsContext(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tabs components must be used within <Tabs>");
  return ctx;
}

/** The options of the list a tab sits in: the list, not the root, is where they are given. */
export const TabsListContext = createContext<TabsListOptions>({});
