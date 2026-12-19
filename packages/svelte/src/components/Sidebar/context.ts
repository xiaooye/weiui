// Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 27bac139d317da34
import type { SidebarController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Sidebar shares with its parts. */
export const SidebarContext = defineContext<CoreBinding<SidebarController>>("Sidebar");

/** What SidebarGroup gives the parts inside it. */
export const SidebarGroupContext = defineContext<{ readonly key: string }>("SidebarGroup");
