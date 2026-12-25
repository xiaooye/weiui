<!-- Generated from packages/core/src/blueprint/components/list-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5bc787a3d34ca061 -->
<!--
@component
Items that belong together, under a name, on one raised surface. In an AppShellPane, a surface already, it draws none.
-->
<script lang="ts">
import { createListGroupController } from "@weiui/core";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { ListGroupContext } from "./context.ts";
import { type ListGroupProps } from "./types.ts";

let { id, label, children, class: className, ...rest }: ListGroupProps = $props();
const generatedId = $props.id();
const binding = bindController(() =>
  createListGroupController({
    id: id ?? generatedId,
    labelled: () =>
      typeof label === "function" ||
      (typeof label === "function" ? undefined : label) !== undefined,
  }),
);
ListGroupContext.set(binding);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-list-group", className]}
>
  {#if typeof label === "function" || ((typeof label === "function" ? undefined : label) !== undefined)}
    <div {...partProps(binding.controller.getLabelProps())} class="wui-list-group__label">
      {#if typeof label === "function"}
        {@render label()}
      {:else}
        {(typeof label === "function" ? undefined : label)}
      {/if}
    </div>
  {/if}<div {...partProps(binding.controller.getItemsProps())} class="wui-list-group__items">
    {@render children?.()}
  </div>
</div>
