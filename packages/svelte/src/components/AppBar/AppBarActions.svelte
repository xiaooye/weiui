<!-- Generated from packages/core/src/blueprint/components/app-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ac295d2f1b8730fd -->
<!--
@component
Its actions.
-->
<script lang="ts">
import { type AppBarActionsProps } from "./types.ts";

let { children, child, class: className, ...rest }: AppBarActionsProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-app-bar__actions", className] } })}
{:else}
  <div {...rest} class={["wui-app-bar__actions", className]}>
    {@render children?.()}
  </div>
{/if}
