<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 55ac024787333cff -->
<!--
@component
The button that narrows and widens the sidebar: named "Toggle sidebar".
-->
<script lang="ts">
import { sidebarStrings as sidebarDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarTriggerProps } from "./types.ts";

let { children, class: className, ...rest }: SidebarTriggerProps = $props();
const env = useConfig();
const root = SidebarContext.get("SidebarTrigger");
</script>

<button
  {...partProps(root.controller.getTriggerProps(), { "aria-label": stringsOf(env, "sidebar", sidebarDefaults)?.toggle, ...rest })}
  class={["wui-sidebar__trigger", className]}
  {@attach diagnosed({"name":"SidebarTrigger","visible":"SidebarTrigger"})}
>
  {#if children}
    {@render children()}
  {:else}
    <span aria-hidden="true" class="wui-sidebar__trigger-icon">
      {root.controller.isCollapsed() ? "☰" : "←"}
    </span>
  {/if}
</button>
