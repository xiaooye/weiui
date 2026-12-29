// Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b3e344736f57b202
import type { TabsController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Tabs shares with its parts. */
export const TabsContext = defineContext<
  CoreBinding<TabsController> & {
    readonly ariaDescribedbyAttribute: string | null | undefined;
    readonly ariaLabelAttribute: string | null | undefined;
    readonly ariaLabelledbyAttribute: string | null | undefined;
  }
>("Tabs");
