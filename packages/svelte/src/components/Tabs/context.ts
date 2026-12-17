import type { TabsController, TabsListOptions } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";

export const tabsContext = defineContext<CoreBinding<TabsController>>("Tabs");

/** The options of the list a tab sits in: the list, not the root, is where they are given. */
export const tabsListContext = defineContext<TabsListOptions>("TabsList");
