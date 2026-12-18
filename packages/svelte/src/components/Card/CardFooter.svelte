<!-- Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 67bdd2ef5a336cb9 -->
<script lang="ts">
import { type CardFooterProps } from "./types.ts";

let { children, child, class: className, ...rest }: CardFooterProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-card__footer", className] } })}
{:else}
  <div {...rest} class={["wui-card__footer", className]}>
    {@render children?.()}
  </div>
{/if}
