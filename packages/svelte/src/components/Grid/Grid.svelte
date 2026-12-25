<!-- Generated from packages/core/src/blueprint/components/grid.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 61953e2af9b61d8f -->
<!--
@component
Lays its children out in rows and columns, as a grid container.
-->
<script lang="ts">
import { cssValue, gridTracks, semanticPart, spacingInset } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type GridProps } from "./types.ts";

let {
  columns,
  rows,
  templateColumns,
  templateRows,
  templateAreas,
  autoFlow,
  autoColumns,
  autoRows,
  gap,
  rowGap,
  columnGap,
  paddingInline,
  paddingBlock,
  justifyItems,
  alignItems,
  justifyContent,
  alignContent,
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: GridProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("grid", "root"), ...rest, "data-auto-flow": autoFlow, "data-gap": gap, "data-row-gap": rowGap, "data-column-gap": columnGap, "data-justify-items": justifyItems, "data-align-items": alignItems, "data-justify-content": justifyContent, "data-align-content": alignContent, "data-inline": inline ? "" : undefined, class: [
    "wui-grid",
    ((columns !== undefined) || (templateColumns !== undefined)) && "wui-grid--columns",
    ((rows !== undefined) || (templateRows !== undefined)) && "wui-grid--rows",
    className,
  ] }, { "grid-template-columns": gridTracks(templateColumns, columns), "grid-template-rows": gridTracks(templateRows, rows), "grid-template-areas": cssValue(templateAreas), "grid-auto-columns": cssValue(autoColumns), "grid-auto-rows": cssValue(autoRows), "padding-inline": spacingInset(paddingInline), "padding-block": spacingInset(paddingBlock) }) })}
{:else}
  <div
    {...semanticPart("grid", "root")}
    {...rest}
    data-auto-flow={autoFlow}
    data-gap={gap}
    data-row-gap={rowGap}
    data-column-gap={columnGap}
    data-justify-items={justifyItems}
    data-align-items={alignItems}
    data-justify-content={justifyContent}
    data-align-content={alignContent}
    data-inline={inline ? "" : undefined}
    class={[
      "wui-grid",
      ((columns !== undefined) || (templateColumns !== undefined)) && "wui-grid--columns",
      ((rows !== undefined) || (templateRows !== undefined)) && "wui-grid--rows",
      className,
    ]}
    style:grid-template-columns={gridTracks(templateColumns, columns)}
    style:grid-template-rows={gridTracks(templateRows, rows)}
    style:grid-template-areas={cssValue(templateAreas)}
    style:grid-auto-columns={cssValue(autoColumns)}
    style:grid-auto-rows={cssValue(autoRows)}
    style:padding-inline={spacingInset(paddingInline)}
    style:padding-block={spacingInset(paddingBlock)}
  >
    {@render children?.()}
  </div>
{/if}
