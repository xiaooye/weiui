<!-- Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7cece335f09106cf -->
<script lang="ts">
import { type CardHeaderProps } from "./types.ts";

let { children, child, class: className, ...rest }: CardHeaderProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-card__header", className] } })}
{:else}
  <div {...rest} class={["wui-card__header", className]}>
    {@render children?.()}
  </div>
{/if}
