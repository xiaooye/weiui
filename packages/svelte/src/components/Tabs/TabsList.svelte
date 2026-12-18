<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e99dd497dc8ee900 -->
<!--
@component
The list of tabs: name it with `aria-label` or `aria-labelledby`.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsListProps } from "./types.ts";

let { children, child, class: className, ...rest }: TabsListProps = $props();
const root = TabsContext.get("TabsList");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getListProps(), rest), class: ["wui-tabs__list", className] } })}
{:else}
  <div {...partProps(root.controller.getListProps(), rest)} class={["wui-tabs__list", className]}>
    {@render children?.()}
  </div>
{/if}
