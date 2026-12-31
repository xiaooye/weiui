// Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 446d1f8459321d30
import type { DrawerController, DrawerPlace } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Drawer shares with its parts. */
export const DrawerContext = defineContext<
  CoreBinding<DrawerController> & { readonly wide: DrawerPlace | undefined }
>("Drawer");
