<!-- Generated from packages/core/src/blueprint/components/stack.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d7462caf6be8a102 -->
<!--
@component
Lays its children out in one direction, as a flex container.
-->
<script lang="ts">
import { atGap, atInset, atSizes, atValue, semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type StackProps } from "./types.ts";

let {
  direction = "column",
  wrap = "nowrap",
  gap,
  rowGap,
  columnGap,
  paddingInline,
  paddingBlock,
  justifyContent,
  alignItems,
  alignContent,
  at,
  inline = false,
  tone,
  children,
  child,
  class: className,
  ...rest
}: StackProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("stack", "root"), ...rest, "data-at": atSizes(at), "data-direction": direction, "data-wrap": wrap, "data-gap": gap, "data-row-gap": rowGap, "data-column-gap": columnGap, "data-justify-content": justifyContent, "data-align-items": alignItems, "data-align-content": alignContent, "data-inline": inline ? "" : undefined, class: ["wui-stack", (tone === "dark") && "dark", className] }, { "padding-inline": atInset(at, "paddingInline", paddingInline), "padding-block": atInset(at, "paddingBlock", paddingBlock), "row-gap": atGap(at, "rowGap", rowGap, gap), "column-gap": atGap(at, "columnGap", columnGap, gap), "flex-direction": atValue(at, "direction", direction, "column"), "flex-wrap": atValue(at, "wrap", wrap, "nowrap"), "align-items": atValue(at, "alignItems", alignItems, "normal"), "justify-content": atValue(at, "justifyContent", justifyContent, "normal") }) })}
{:else}
  <div
    {...semanticPart("stack", "root")}
    {...rest}
    data-at={atSizes(at)}
    data-direction={direction}
    data-wrap={wrap}
    data-gap={gap}
    data-row-gap={rowGap}
    data-column-gap={columnGap}
    data-justify-content={justifyContent}
    data-align-items={alignItems}
    data-align-content={alignContent}
    data-inline={inline ? "" : undefined}
    class={["wui-stack", (tone === "dark") && "dark", className]}
    style:padding-inline={atInset(at, "paddingInline", paddingInline)}
    style:padding-block={atInset(at, "paddingBlock", paddingBlock)}
    style:row-gap={atGap(at, "rowGap", rowGap, gap)}
    style:column-gap={atGap(at, "columnGap", columnGap, gap)}
    style:flex-direction={atValue(at, "direction", direction, "column")}
    style:flex-wrap={atValue(at, "wrap", wrap, "nowrap")}
    style:align-items={atValue(at, "alignItems", alignItems, "normal")}
    style:justify-content={atValue(at, "justifyContent", justifyContent, "normal")}
  >
    {@render children?.()}
  </div>
{/if}
