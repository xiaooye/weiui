<!-- Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ca3cad5571d0fe9d -->
<!--
@component
The popup at the caret: the listbox, named by the trigger's `label`, and its status ("No matches", "Loading") outside it. Rendered only while open. Its content replaces the listbox and the status: a PromptTriggerItem for each of the shown items. The `item` slot (`{ item, index }`) replaces only each item's content.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { PromptTriggerContext } from "./context.ts";
import PromptTriggerEmpty from "./PromptTriggerEmpty.svelte";
import PromptTriggerItem from "./PromptTriggerItem.svelte";
import { type PromptTriggerPopupProps } from "./types.ts";

let { children, item, class: className, ...rest }: PromptTriggerPopupProps = $props();
const root = PromptTriggerContext.get("PromptTriggerPopup");
let popupElement: HTMLElement | null = $state(null);
useSync(
  () => [root.state.kind, root.state.query, root.state.start],
  () => root.controller.placeAt(popupElement),
);
</script>

{#if root.state.open}
  <div
    {...partProps(root.controller.getPopupProps(), rest)}
    bind:this={popupElement}
    class={[className]}
  >
    {#if children}
      {@render children()}
    {:else}
      <div {...partProps(root.controller.getListboxProps())}>
        {#each root.controller.getItems() as entry, at (entry?.value)}
          {#if item !== undefined}
            <PromptTriggerItem index={at}>
              {@render item?.({ item: entry, index: at })}
            </PromptTriggerItem>
          {:else}
            <PromptTriggerItem index={at} />
          {/if}
        {/each}
      </div><PromptTriggerEmpty />
    {/if}
  </div>
{/if}
