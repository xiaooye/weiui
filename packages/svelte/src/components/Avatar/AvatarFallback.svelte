<!-- Generated from packages/core/src/blueprint/components/avatar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d3b7ffc8f3630d0d -->
<!--
@component
What stands in for its picture, written out.
-->
<script lang="ts">
import { type AvatarFallbackProps } from "./types.ts";

let { children, child, class: className, ...rest }: AvatarFallbackProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-avatar__fallback", className] } })}
{:else}
  <span {...rest} class={["wui-avatar__fallback", className]}>
    {@render children?.()}
  </span>
{/if}
