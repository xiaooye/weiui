<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 552b70a73887649c -->
<!--
@component
"Sending", "Stopped", "Response failed": visible text, not a live region. Nothing otherwise.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MessageContext } from "./context.ts";
import { type MessageStatusProps } from "./types.ts";

let { children, class: className, ...rest }: MessageStatusProps = $props();
const root = MessageContext.get("MessageStatus");
</script>

{#if children !== undefined || (root.controller.getStatusText() !== undefined)}
  <div {...partProps(root.controller.getStatusProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      {root.controller.getStatusText()}
    {/if}
  </div>
{/if}
