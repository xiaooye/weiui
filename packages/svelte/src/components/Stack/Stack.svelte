<!-- Generated from packages/core/src/blueprint/components/stack.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 74a1e5e7b96a63f7 -->
<!--
@component
Lays its children out in one direction, as a flex container.
-->
<script lang="ts">
import { semanticPart, spacingInset } from "@weiui/core";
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
  inline = false,
  tone,
  children,
  child,
  class: className,
  ...rest
}: StackProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("stack", "root"), ...rest, "data-direction": direction, "data-wrap": wrap, "data-gap": gap, "data-row-gap": rowGap, "data-column-gap": columnGap, "data-justify-content": justifyContent, "data-align-items": alignItems, "data-align-content": alignContent, "data-inline": inline ? "" : undefined, class: ["wui-stack", (tone === "dark") && "dark", className] }, { "padding-inline": spacingInset(paddingInline), "padding-block": spacingInset(paddingBlock) }) })}
{:else}
  <div
    {...semanticPart("stack", "root")}
    {...rest}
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
    style:padding-inline={spacingInset(paddingInline)}
    style:padding-block={spacingInset(paddingBlock)}
  >
    {@render children?.()}
  </div>
{/if}
