<!-- Generated from packages/core/src/blueprint/components/stack-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 910b8feedd5cb8e1 -->
<!--
@component
One item of a stack, with its own flex properties.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type StackItemProps } from "./types.ts";

let {
  grow,
  shrink,
  basis,
  alignSelf,
  children,
  child,
  class: className,
  ...rest
}: StackItemProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("stack-item", "root"), ...rest, "data-basis": basis, "data-align-self": alignSelf, class: ["wui-stack__item", className] }, { "flex-grow": grow, "flex-shrink": shrink }) })}
{:else}
  <div
    {...semanticPart("stack-item", "root")}
    {...rest}
    data-basis={basis}
    data-align-self={alignSelf}
    class={["wui-stack__item", className]}
    style:flex-grow={grow}
    style:flex-shrink={shrink}
  >
    {@render children?.()}
  </div>
{/if}
