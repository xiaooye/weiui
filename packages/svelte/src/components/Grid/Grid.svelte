<!-- Generated from packages/core/src/blueprint/components/grid.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b66dec0e99fc5775 -->
<!--
@component
Lays its children out in rows and columns, as a grid container.
-->
<script lang="ts">
import { atGap, atInset, atSizes, atTracks, atValue, cssValue, semanticPart } from "@weiui/core";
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
  at,
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: GridProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("grid", "root"), ...rest, "data-at": atSizes(at), "data-auto-flow": autoFlow, "data-gap": gap, "data-row-gap": rowGap, "data-column-gap": columnGap, "data-justify-items": justifyItems, "data-align-items": alignItems, "data-justify-content": justifyContent, "data-align-content": alignContent, "data-inline": inline ? "" : undefined, class: [
    "wui-grid",
    ((columns !== undefined) || (templateColumns !== undefined)) && "wui-grid--columns",
    ((rows !== undefined) || (templateRows !== undefined)) && "wui-grid--rows",
    className,
  ] }, { "grid-template-columns": atTracks(at, "columns", templateColumns, columns), "grid-template-rows": atTracks(at, "rows", templateRows, rows), "grid-template-areas": cssValue(templateAreas), "grid-auto-columns": cssValue(autoColumns), "grid-auto-rows": cssValue(autoRows), "padding-inline": atInset(at, "paddingInline", paddingInline), "padding-block": atInset(at, "paddingBlock", paddingBlock), "row-gap": atGap(at, "rowGap", rowGap, gap), "column-gap": atGap(at, "columnGap", columnGap, gap), "justify-items": atValue(at, "justifyItems", justifyItems, "normal"), "align-items": atValue(at, "alignItems", alignItems, "normal"), "justify-content": atValue(at, "justifyContent", justifyContent, "normal") }) })}
{:else}
  <div
    {...semanticPart("grid", "root")}
    {...rest}
    data-at={atSizes(at)}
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
    style:grid-template-columns={atTracks(at, "columns", templateColumns, columns)}
    style:grid-template-rows={atTracks(at, "rows", templateRows, rows)}
    style:grid-template-areas={cssValue(templateAreas)}
    style:grid-auto-columns={cssValue(autoColumns)}
    style:grid-auto-rows={cssValue(autoRows)}
    style:padding-inline={atInset(at, "paddingInline", paddingInline)}
    style:padding-block={atInset(at, "paddingBlock", paddingBlock)}
    style:row-gap={atGap(at, "rowGap", rowGap, gap)}
    style:column-gap={atGap(at, "columnGap", columnGap, gap)}
    style:justify-items={atValue(at, "justifyItems", justifyItems, "normal")}
    style:align-items={atValue(at, "alignItems", alignItems, "normal")}
    style:justify-content={atValue(at, "justifyContent", justifyContent, "normal")}
  >
    {@render children?.()}
  </div>
{/if}
