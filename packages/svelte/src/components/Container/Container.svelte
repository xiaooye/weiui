<!-- Generated from packages/core/src/blueprint/components/container.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cbb9ea903edbeb58 -->
<!--
@component
Centres its content and bounds its width.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type ContainerProps } from "./types.ts";

let { padding, maxWidth, children, child, class: className, ...rest }: ContainerProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("container", "root"), ...rest, class: ["wui-container", (padding === "none") && "wui-p-0", className] }, { "max-inline-size": maxWidth }) })}
{:else}
  <div
    {...semanticPart("container", "root")}
    {...rest}
    class={["wui-container", (padding === "none") && "wui-p-0", className]}
    style:max-inline-size={maxWidth}
  >
    {@render children?.()}
  </div>
{/if}
