<!-- Generated from packages/core/src/blueprint/components/timeline.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3802c4510153ab3d -->
<!--
@component
Events in order, each a `TimelineItem`.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type TimelineProps } from "./types.ts";

let { mode = "default", children, child, class: className, ...rest }: TimelineProps = $props();
</script>

{#if child}
  {@render child({ props: { ...semanticPart("timeline", "root"), ...rest, "data-mode": mode, class: ["wui-timeline", className] } })}
{:else}
  <ol
    {...semanticPart("timeline", "root")}
    {...rest}
    data-mode={mode}
    class={["wui-timeline", className]}
  >
    {@render children?.()}
  </ol>
{/if}
