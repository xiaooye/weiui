<!-- Generated from packages/core/src/blueprint/components/list-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated fd5c2ff0013dcf46 -->
<!--
@component
Items that belong together, under a name, on one raised surface: the settings of one thing, each a ListItem with its `value`, `checked`, `href` or an action in `trailing`. In an AppShellPane, a surface already, it draws none.
-->
<script lang="ts">
import { arriveAt, createListGroupController } from "@weiui/core";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { ListGroupContext } from "./context.ts";
import { type ListGroupProps } from "./types.ts";

let {
  id,
  label,
  arrived = false,
  description,
  children,
  class: className,
  ...rest
}: ListGroupProps = $props();
const generatedId = $props.id();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createListGroupController({
    described: () =>
      typeof description === "function" ||
      (typeof description === "function" ? undefined : description) !== undefined,
    id: id ?? generatedId,
    labelled: () =>
      typeof label === "function" ||
      (typeof label === "function" ? undefined : label) !== undefined,
  }),
);
ListGroupContext.set(binding);
whileOn(
  () => arrived,
  () => arriveAt(elementElement, "start"),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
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
  </div>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
    <div
      {...partProps(binding.controller.getDescriptionProps())}
      class="wui-list-group__description"
    >
      {#if typeof description === "function"}
        {@render description()}
      {:else}
        {(typeof description === "function" ? undefined : description)}
      {/if}
    </div>
  {/if}
</div>
