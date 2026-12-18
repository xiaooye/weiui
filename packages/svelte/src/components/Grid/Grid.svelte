<!-- Generated from packages/core/src/blueprint/components/grid.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4e22eebebbc94b5d -->
<!--
@component
Lays its content out in equal columns.
-->
<script lang="ts">
import { gridColumns, semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type GridProps } from "./types.ts";

let { columns, gap, children, child, class: className, ...rest }: GridProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("grid", "root"), ...rest, class: ["wui-grid", className] }, { "grid-template-columns": gridColumns(columns), gap: gap === undefined ? undefined : `var(--wui-spacing-${gap})` }) })}
{:else}
  <div
    {...semanticPart("grid", "root")}
    {...rest}
    class={["wui-grid", className]}
    style:grid-template-columns={gridColumns(columns)}
    style:gap={gap === undefined ? undefined : `var(--wui-spacing-${gap})`}
  >
    {@render children?.()}
  </div>
{/if}
