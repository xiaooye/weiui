<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a3a78645bda4b3fb -->
<!--
@component
The grip at the top of a bottom drawer, wherever in it it is written: a finger pulls the drawer by it, and a press takes it to its next height, or closes one that has a single height.
-->
<script lang="ts">
import { drawerStrings as drawerDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerHandleProps } from "./types.ts";

let { class: className, ...rest }: DrawerHandleProps = $props();
const env = useConfig();
const root = DrawerContext.get("DrawerHandle");
</script>

<button
  {...partProps(root.controller.getHandleProps(), { ...rest, "aria-label": root.controller.canExpand() ? stringsOf(env, "drawer", drawerDefaults).expand : stringsOf(env, "drawer", drawerDefaults).collapse })}
  class={["wui-drawer__handle", className]}
  {@attach diagnosed({"name":"DrawerHandle","visible":"DrawerHandle"})}
></button>
