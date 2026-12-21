<!-- Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e4bd83a3290b063c -->
<script lang="ts">
import { type CardContentProps } from "./types.ts";

let { children, child, class: className, ...rest }: CardContentProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-card__content", className] } })}
{:else}
  <div {...rest} class={["wui-card__content", className]}>
    {@render children?.()}
  </div>
{/if}
