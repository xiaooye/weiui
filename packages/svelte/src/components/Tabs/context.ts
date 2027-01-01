// Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated e1ab0ee25511b86c
import type { TabsController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Tabs shares with its parts. */
export const TabsContext = defineContext<
  CoreBinding<TabsController> & {
    readonly variant: "segmented" | "plain";
    readonly ariaDescribedbyAttribute: string | null | undefined;
    readonly ariaLabelAttribute: string | null | undefined;
    readonly ariaLabelledbyAttribute: string | null | undefined;
  }
>("Tabs");
