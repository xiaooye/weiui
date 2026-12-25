<!-- Generated from packages/core/src/blueprint/components/list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3c8b8ffa9b22ca6d -->
<!--
@component
Items one above another, their ends lined up, a thin line between rows. Give it a name.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { ListContext } from "./context.ts";
import { type ListProps } from "./types.ts";

let {
  density = "comfortable",
  label,
  children,
  child,
  class: className,
  ...rest
}: ListProps = $props();
ListContext.set({
  get density() {
    return density;
  },
});
</script>

{#if child}
  {@render child({ props: { role: "list", "aria-label": label, ...semanticPart("list", "root"), ...rest, class: ["wui-list", className] } })}
{:else}
  <div
    role="list"
    aria-label={label}
    {...semanticPart("list", "root")}
    {...rest}
    class={["wui-list", className]}
  >
    {@render children?.()}
  </div>
{/if}
