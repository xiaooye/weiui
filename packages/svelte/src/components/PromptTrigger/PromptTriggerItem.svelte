<!-- Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 14b53efb2c2db5a4 -->
<!--
@component
One option. A press chooses it and leaves focus in the textarea; hovering highlights it. By default its label, then its description.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptTriggerContext } from "./context.ts";
import { type PromptTriggerItemProps } from "./types.ts";

let { index, children, class: className, ...rest }: PromptTriggerItemProps = $props();
const root = PromptTriggerContext.get("PromptTriggerItem");
</script>

<div {...partProps(root.controller.getItemProps(index), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    <span {...partProps(root.controller.getItemLabelProps(index))}>
      {root.controller.getItem(index)?.label}
    </span>{#if root.controller.getItem(index)?.description}
      <span {...partProps(root.controller.getItemDescriptionProps(index))}>
        {root.controller.getItem(index)?.description}
      </span>
    {/if}
  {/if}
</div>
