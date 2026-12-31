// Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 710f5996af850dcc
import type { DrawerController, DrawerPlace } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Drawer shares with its parts. */
export const DrawerContext = defineContext<
  CoreBinding<DrawerController> & {
    triggerElement: HTMLElement | null;
    readonly wide: DrawerPlace | undefined;
  }
>("Drawer");
