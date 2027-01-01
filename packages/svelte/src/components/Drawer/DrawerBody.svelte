<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3a7708924e1a0c5a -->
<!--
@component
The part of a bottom drawer that scrolls: only from its top does a finger pull the drawer down.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerBodyProps } from "./types.ts";

let { children, child, class: className, ...rest }: DrawerBodyProps = $props();
const root = DrawerContext.get("DrawerBody");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getBodyProps(), rest), class: ["wui-drawer__body", className] } })}
{:else}
  <div
    {...partProps(root.controller.getBodyProps(), rest)}
    class={["wui-drawer__body", className]}
  >
    {@render children?.()}
  </div>
{/if}
