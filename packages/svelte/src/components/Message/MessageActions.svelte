<!-- Generated from packages/core/src/blueprint/components/ai/message.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated af25d5466d1595cc -->
<!--
@component
A group named "Message actions": copy, retry, edit, feedback.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MessageContext } from "./context.ts";
import { type MessageActionsProps } from "./types.ts";

let { children, child, class: className, ...rest }: MessageActionsProps = $props();
const root = MessageContext.get("MessageActions");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getActionsProps(), rest), class: [className] } })}
{:else}
  <div {...partProps(root.controller.getActionsProps(), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
