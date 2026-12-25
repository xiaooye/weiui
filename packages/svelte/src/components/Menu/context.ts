// Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 936a2dcc0bdfe96b
import type { MenuController } from "@weiui/core";
import type { Collection } from "../../binding/collection.svelte.ts";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Menu shares with its parts. */
export const MenuContext = defineContext<
  CoreBinding<MenuController> & {
    contextTriggerElement: HTMLElement | null;
    triggerElement: HTMLElement | null;
    readonly side: "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: "start" | "center" | "end";
    readonly offset: number;
  }
>("Menu");

/** What MenuGroup gives the parts inside it. */
export const MenuGroupContext = defineContext<{ readonly key: string }>("MenuGroup");

/** MenuContent's items, which tell it of themselves. */
export const MenuContentItems = defineContext<Collection>("MenuContent");
